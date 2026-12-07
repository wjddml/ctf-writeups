# Second Stamp

Cyber Apocalypse 2026 — blockchain (Sui Move). 패키지 일곱 개 구성이고, 목표는 금고가 들고 있는
자산을 버퍼·수수료·두 풀까지 여덟 개 값 전부 한도 아래로 내리는 것이다.
한도는 `RESIDUAL_LIMIT_A = 2.5e16`, `RESIDUAL_LIMIT_B = 1e8`.

## 취약점

발행과 상환이 서로 다른 변수를 본다.

```move
// 발행 — calculate_aum
// old_counter accounted_a/b + travel_counter 유동성 환산값 + 버퍼  = 포지션 장부값

// 상환 — remove_liquidity_by_percent / remove_share
let amount_a = mul_div(pool.reserve_a.value(), numerator, denominator);
```

AUM은 포지션 장부값을 세고 출금은 풀 리저브를 지급한다. travel 쪽에서 이 차이가 가장 크다.

```
            AUM이 세는 값     리저브
old_counter   8.7e16          1e18       11.5배
travel        166,666         1.4e19     8.4e13배
```

LP 지분 1%를 확보하면 AUM 기준으로는 거의 아무 가치도 내지 않고 travel 리저브의 1%를 받아간다.

## 버전 게이팅

`Versioned`는 1로 생성되고 `set_version`이 한 번도 호출되지 않는다. `assert_supported`의 비교가
`<=`라서 v1·v2·v3 로직 패키지가 모두 호출 가능하다. Sui에서 업그레이드된 구버전 패키지가 자기
주소로 남는다는 성질과 맞물려, 한 트랜잭션 안에서 버전을 섞을 수 있다.

v2가 유리한 이유는 AUM이 두 겹으로 붕괴하기 때문이다.

```
quote_bin_from_price(2.5e9)   1e20/25 = 4e18 >= 1.01e10  →  항상 bin 101
                              경계는 1e10 스케일, 값은 1e18 스케일
                              포지션 lower=upper=100 → 범위 밖 → MAINTENANCE_MARGIN (1e12, 1)

base_value_in_quote()         곱하기 전에 base를 1e12로 나눈다 (정수 나눗셈)
                              → 1e12 미만 base는 0으로 집계
```

그래서 AUM 하한이 v2는 2,501, v3는 3.6e7이다. 약 14,000배 차이고, v3 단독으로는 `ACCRUED_FEE_A`
7e15가 매 갱신마다 다시 더해져 잔여가 수렴하지 않는다.

그런데 travel 출금 경로는 v3에만 있다. **회계는 v2, 출금은 v3 프로필 3으로 섞는다.**

## 함정

`begin_withdraw`는 프로필 1 영수증을 만들고, 완료 조건이 이렇게 되어 있다.

```move
assert!(old_counter_done && (withdrawal_profile != 3 || secondary_done) && ... , EPendingPositions);
```

프로필 1이면 괄호가 `secondary_done`과 무관하게 참이라, travel 레그를 건드리지 않고도 출금이
완료된다. 동시에 `withdraw_travel_counter`는 프로필 1을 거부한다. 에러 없이 가장 큰 풀만
못 건드린 채 끝나므로 `new_withdraw_cert`(프로필 3)를 써야 한다.

낚시 세 개 — `legacy.move`는 네 함수 전부 abort, 오라클은 `update_price`가 권한 검사 없이
공개되어 있지만 등록된 `PriceInfoObject`에 값 변경 함수가 없어 2.5e9 고정, 플래시 론은 AUM을
1e6까지 떨어뜨리는 진짜 가속기지만 필수가 아니다. 최종 풀이에는 쓰이지 않았고 경로는
`x.mjs`에 남아 있다.

## 수치

```
1라운드  v2 AUM 51,002,501, 입금 가치 3.5e6 → LP 지분 6.42%
         travel 8.99e17 + old 6.42e16 + 버퍼·수수료 지분 ≈ 9.6e17  (투입 1e15)
수렴     입금이 버퍼로 들어가 지분이 라운드마다 커진다. 3라운드에 여덟 값 전부 한도 아래.
```

## 실행

```
bash go.sh          # 인스턴스 시작 → claim → 1라운드
bash r2.sh <pale_wax 객체> <gold_fleck 객체>
```

`go.sh`의 `B`에 인스턴스 base URL을 넣어야 한다. `d.json`은 플랫폼 API가 내려주는 배포 정보
(플레이어 주소와 개인키, 공유 객체 ID들)로, 키가 들어 있어 이 레포에는 포함하지 않았다.
`go.sh`가 실행 중에 받아서 저장하는 파일이다.

```
ids(){ sui client objects 2>&1 | grep -B3 "$1" | grep objectId | grep -oE '0x[0-9a-f]{64}' | head -1; }
```

라운드마다 코인 객체 ID가 새로 생기므로 타입 이름으로 역추적해 넘긴다. `f.jq`는 같은 일을
`sui client objects --json`에 대고 하는 jq 필터다.

`x.mjs`는 `@mysten/sui` SDK로 먼저 시도했다가 폐기한 스크립트다. 아래 환경 문제로 체인에
붙지 못해 실행된 적이 없지만, 플래시 론을 포함한 라운드 구성과 코인 병합 처리가 들어 있어
기록으로 남겼다.

## 환경

문제 서버 RPC가 gRPC만 서빙해서 `@mysten/sui` SDK는 `POST /`에 404가 돌아온다. `sui` CLI는
같은 엔드포인트에 정상 접속되므로 CLI PTB로 전부 처리했다. move call 열 개를 한 PTB에 묶으면
가스가 부족해 `--gas-budget 3000000000`이 필요하다.

풀이 설명: https://wjddml.github.io/writeups/second-stamp/
