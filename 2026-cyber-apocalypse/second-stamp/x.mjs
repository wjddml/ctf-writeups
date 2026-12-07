import fs from 'fs';
import { SuiClient } from '@mysten/sui/client';
import { Transaction } from '@mysten/sui/transactions';
import { Ed25519Keypair } from '@mysten/sui/keypairs/ed25519';
import { decodeSuiPrivateKey } from '@mysten/sui/cryptography';

const D = JSON.parse(fs.readFileSync('./d.json','utf8')).deployment, O = D.objectIds;
const RPC = D.rpcUrl, PK = D.playerPrivateKey, SETUP = D.packageId, CHAL = D.challengeObjectId;
const HOUSE=O.house, CONF=O.config, VER=O.versioned, ORA=O.oracle;
const OLD=O.oldCounterPool, TRAV=O.travelCounterPool, CM=O.claimMarksPackage;
const V2=O.v2, V3=O.v3, CLOCK='0x6';
const WAX=`${CM}::pale_wax::PALE_WAX`, GOLD=`${CM}::gold_fleck::GOLD_FLECK`;
const FLASH=20_000_000_000_000_000n, REPAY=20_018_000_000_000_000n;

const kp = Ed25519Keypair.fromSecretKey(decodeSuiPrivateKey(PK).secretKey);
const ME = kp.getPublicKey().toSuiAddress();
const c  = new SuiClient({ url: RPC });

const go = async (tx) => {
  tx.setGasBudget(2_000_000_000);
  const r = await c.signAndExecuteTransaction({ signer: kp, transaction: tx, options:{showEffects:true} });
  await c.waitForTransaction({ digest: r.digest });
  if (r.effects.status.status !== 'success') throw new Error(r.effects.status.error || 'fail');
  return r;
};
const bal = async (t) => (await c.getBalance({ owner: ME, coinType: t })).totalBalance;
async function merge(tx, t) {
  const ids = (await c.getCoins({ owner: ME, coinType: t })).data.map(x => x.coinObjectId);
  if (!ids.length) throw new Error('no coin ' + t);
  const p = tx.object(ids[0]);
  if (ids.length > 1) tx.mergeCoins(p, ids.slice(1).map(i => tx.object(i)));
  return p;
}

async function round(useFlash) {
  const tx = new Transaction();
  const wax = await merge(tx, WAX), gold = await merge(tx, GOLD);
  let rc = null;
  if (useFlash) {
    const [fc, r] = tx.moveCall({ target:`${V3}::flash::flash_loan_base`,
      arguments:[tx.object(HOUSE), tx.object(CONF), tx.object(VER), tx.pure.u64(FLASH)] });
    tx.mergeCoins(wax, [fc]); rc = r;
  }
  tx.moveCall({ target:`${V2}::accounting::refresh_aum`,
    arguments:[tx.object(HOUSE), tx.object(VER), tx.object(OLD), tx.object(ORA), tx.object(CLOCK)] });
  const lp = tx.moveCall({ target:`${V3}::accounting::deposit`,
    arguments:[tx.object(HOUSE), tx.object(CONF), tx.object(VER), wax, gold] });
  const ct = tx.moveCall({ target:`${V3}::withdraw::new_withdraw_cert`,
    arguments:[tx.object(HOUSE), tx.object(CONF), tx.object(VER), lp] });
  tx.moveCall({ target:`${V3}::withdraw::process_old_counter`,      arguments:[tx.object(HOUSE), ct, tx.object(OLD)] });
  tx.moveCall({ target:`${V3}::withdraw::withdraw_travel_counter`,  arguments:[tx.object(HOUSE), ct, tx.object(TRAV)] });
  tx.moveCall({ target:`${V3}::withdraw::collect_position_fees`,    arguments:[tx.object(HOUSE), ct, tx.object(OLD), tx.object(TRAV)] });
  tx.moveCall({ target:`${V3}::withdraw::collect_position_rewards`, arguments:[tx.object(HOUSE), ct, tx.object(OLD), tx.object(TRAV)] });
  tx.moveCall({ target:`${V3}::withdraw::process_buffer`,           arguments:[tx.object(HOUSE), ct] });
  const [ow, og] = tx.moveCall({ target:`${V3}::withdraw::complete_withdraw`, arguments:[tx.object(HOUSE), ct] });
  if (rc) {
    const rp = tx.splitCoins(ow, [tx.pure.u64(REPAY)]);
    tx.moveCall({ target:`${V3}::flash::repay_flash_loan_base`, arguments:[tx.object(HOUSE), rc, rp] });
  }
  tx.transferObjects([ow, og], ME);
  await go(tx);
}

{ const tx = new Transaction();
  const [w,g] = tx.moveCall({ target:`${SETUP}::setup::claim`, arguments:[tx.object(CHAL)] });
  tx.transferObjects([w,g], ME); await go(tx); console.log('claimed'); }

for (let i = 1; i <= 5; i++) {
  try { await round(true); console.log(`R${i} flash  wax=${await bal(WAX)} gold=${await bal(GOLD)}`); }
  catch (e) {
    try { await round(false); console.log(`R${i} plain  wax=${await bal(WAX)} gold=${await bal(GOLD)}`); }
    catch (e2) { console.log(`R${i} stop: ${String(e2).slice(0,160)}`); break; }
  }
}
