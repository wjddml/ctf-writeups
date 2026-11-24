# Caldrin's Day Away

Cyber Apocalypse 2026 — blockchain. 컨트랙트 일곱 개 구성이고 목표는 금고
`DocksideSharehouse`의 CROWN 잔고를 150,000 아래로 내리는 것이다.

`DocksideMarket`이 거래소와 자산 평가기를 겸한다. 평가 함수는 이렇게 생겼다.

```solidity
return (cargoMarkAmount * reserve) / totalCargoMarks;
```

`Setup`이 승인한 질의에서 `cargoMarkAmount`와 `totalCargoMarks`가 둘 다
`1_000_000e6`이라 비율이 1이다. 즉 이 함수는 **`crownReserve`를 그대로 반환한다.**
환율도 가격도 아니고 거래소 한쪽 잔고의 사본이다.

금고의 `recountHoldings`에는 권한 검사도 변화율 상한도 이전 값과의 비교도 없다.
`external`이고 승인된 주문은 `setup.buildPublicRecountOrder()`로 공개되어 있다.
출금액이 `recordedHoldings`에 비례하므로, 지분을 먼저 확보한 뒤 그 값을 키우면
같은 지분이 더 많은 CROWN을 뽑는다.

`PublicStampDesk`의 화이트리스트는 "무엇을 물어볼 수 있는가"만 고정한다.
**질의는 고정되어 있지만 답은 고정되어 있지 않다.**

순서가 제약에서 결정된다. 금고가 `LOAN_ACTIVE`로 대출 중 입금을 막고, travel purse
크레딧이 입금액을 10,000으로 묶는다. 그래서 지분 확보는 플래시 론 **이전**이어야 하고,
늘릴 수 있는 자유도는 `recordedHoldings` 하나만 남는다. 가드가 없어도 순서는 같다 —
`leaveGoods`가 지분을 `recordedHoldings`로 나눠 계산하므로 부풀린 뒤 입금하면
분모가 91배 커진다.

travel purse는 코인과 크레딧을 `msg.sender`에게 같이 붙인다. 공격 컨트랙트가
직접 호출해야 하고, EOA로 먼저 받으면 크레딧이 EOA에 남아 입금이 불가능해진다.

```
지분 확보     10,000 입금 → 9,900e18 claim mark (0.990099%)
시장 조작     90,000,000 대출 → 전량 SALT 교환 → crownReserve 91,000,000
가치 갱신     recordedHoldings = 91,000,000
지분 청구     900,990 CROWN 수령 → 금고 잔고 109,009 < 150,000
상환          SALT 되팔아 90,000,000 복원 후 transfer
```

교환 공식에 수수료가 없어 `(reserveIn + amountIn) * (reserveOut - amountOut)`이
보존된다. 왕복이 무손실이라 훔친 CROWN을 상환에 쓰지 않아도 된다. 수수료가 있는
AMM이면 대출 규모나 상환 재원을 따로 계산해야 했다.

```
forge script script/Solve.s.sol --rpc-url $RPC --broadcast
```

문제 컨트랙트는 포함하지 않았다. `Exploit.sol`과 `Solve.s.sol`만 있다.

Writeup: https://wjddml.github.io/writeups/caldrins-day-away/
