#!/bin/bash
d(){ jq -r "$1" d.json; }
ME=$(d .deployment.playerAddress); HOUSE=$(d .deployment.objectIds.house)
CONF=$(d .deployment.objectIds.config); VER=$(d .deployment.objectIds.versioned)
ORA=$(d .deployment.objectIds.oracle); OLD=$(d .deployment.objectIds.oldCounterPool)
TRAV=$(d .deployment.objectIds.travelCounterPool); V3=$(d .deployment.objectIds.v3); V2=$(d .deployment.objectIds.v2); V2=$(d .deployment.objectIds.v2)
sui client ptb --gas-budget 3000000000 \
  --move-call $V2::accounting::refresh_aum @$HOUSE @$VER @$OLD @$ORA @0x6 \
  --move-call $V3::accounting::deposit @$HOUSE @$CONF @$VER @$1 @$2 --assign lp \
  --move-call $V3::withdraw::new_withdraw_cert @$HOUSE @$CONF @$VER lp --assign ct \
  --move-call $V3::withdraw::process_old_counter @$HOUSE ct @$OLD \
  --move-call $V3::withdraw::withdraw_travel_counter @$HOUSE ct @$TRAV \
  --move-call $V3::withdraw::collect_position_fees @$HOUSE ct @$OLD @$TRAV \
  --move-call $V3::withdraw::collect_position_rewards @$HOUSE ct @$OLD @$TRAV \
  --move-call $V3::withdraw::process_buffer @$HOUSE ct \
  --move-call $V3::withdraw::complete_withdraw @$HOUSE ct --assign o \
  --transfer-objects "[o.0, o.1]" @$ME 2>&1 | grep -E 'Status:|Abort|Error' | head -4
