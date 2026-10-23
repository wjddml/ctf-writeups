# SunshineCTF 2026

pwn 2문제. 둘 다 커스텀 프레임 프로토콜을 복원해야 입력이 닿는다.

| 문제 | 버그 | 경로 |
|---|---|---|
| [safe-house](./safe-house) | 슬롯 인덱스 하한 미검사 + SUBMIT 스택 오버플로 | 인코딩 함수를 ROP로 호출해 음수 인덱스 요청 전송 |
| [homemaker](./homemaker) | 카드 쓰기 off-by-one — 가드 `capacity < n`, 루프 `i <= n` | CRC를 조작해 capacity 확장 → 누수 → 리턴 주소 덮기 |

글

- https://wjddml.github.io/writeups/safe-house/
- https://wjddml.github.io/writeups/homemaker/

바이너리와 동봉된 `libc`/`ld`는 포함하지 않는다.
