#!/bin/bash
B=${B:?set B to the challenge instance base URL, e.g. http://HOST:PORT}
curl -s -X POST $B/api/instance/start >/dev/null; sleep 3
until curl -s $B/api/instance | jq -e '.deployment.objectIds' >/dev/null 2>&1; do sleep 2; done
curl -s $B/api/instance > d.json
d(){ jq -r "$1" d.json; }
ME=$(d .deployment.playerAddress);   PKEY=$(d .deployment.playerPrivateKey)
SETUP=$(d .deployment.packageId);    CHAL=$(d .deployment.challengeObjectId)
HOUSE=$(d .deployment.objectIds.house); CONF=$(d .deployment.objectIds.config)
VER=$(d .deployment.objectIds.versioned); ORA=$(d .deployment.objectIds.oracle)
OLD=$(d .deployment.objectIds.oldCounterPool); TRAV=$(d .deployment.objectIds.travelCounterPool)
V3=$(d .deployment.objectIds.v3); V2=$(d .deployment.objectIds.v2)
sui keytool import "$PKEY" ed25519 >/dev/null 2>&1
sui client switch --env ss2 >/dev/null 2>&1
sui client switch --address $ME >/dev/null
echo "player=$ME  expires=$(d .deployment.expiresAt)"
sui client ptb --gas-budget 3000000000 \
  --move-call $SETUP::setup::claim @$CHAL --assign s \
  --move-call $V2::accounting::refresh_aum @$HOUSE @$VER @$OLD @$ORA @0x6 \
  --move-call $V3::accounting::deposit @$HOUSE @$CONF @$VER s.0 s.1 --assign lp \
  --move-call $V3::withdraw::new_withdraw_cert @$HOUSE @$CONF @$VER lp --assign ct \
  --move-call $V3::withdraw::process_old_counter @$HOUSE ct @$OLD \
  --move-call $V3::withdraw::withdraw_travel_counter @$HOUSE ct @$TRAV \
  --move-call $V3::withdraw::collect_position_fees @$HOUSE ct @$OLD @$TRAV \
  --move-call $V3::withdraw::collect_position_rewards @$HOUSE ct @$OLD @$TRAV \
  --move-call $V3::withdraw::process_buffer @$HOUSE ct \
  --move-call $V3::withdraw::complete_withdraw @$HOUSE ct --assign o \
  --transfer-objects "[o.0, o.1]" @$ME 2>&1 | grep -E 'Status:|Abort|Error' | head -5
echo "--- objects ---"
sui client objects --json | head -30
