# Saint Vespers and the Copper Choir

`vespers` — amd64, PIE, Full RELRO, canary, SHSTK, IBT. glibc 2.35
(Ubuntu GLIBC 2.35-0ubuntu3.14). 원본 C 코드가 함께 배포됐다.

`op_retire`가 transcript와 객체를 해제한 뒤 해제된 청크에 `c->active = 0`을 쓴다.
`choir[idx]`와 `c->transcript`는 지워지지 않고, 그 쓰기가 `+0x50`이라 tcache의
`next`/`key`를 비껴간다. `op_restore`가 `active`를 1로 되돌리면 해제된 객체가 모든
검사를 다시 통과한다.

`sizeof(chorister_t)`는 `0x58`이고 transcript 길이는 `1..0x1000`에서 호출자가 정한다.
따라서 `0x58` transcript가 객체와 같은 `0x60` bin을 쓴다. `recruit` 한 번이 그 bin에서
두 번 할당하는데 첫 번째는 새 객체, 두 번째는 내용을 전부 쓰는 버퍼다. 해제된 객체
둘을 bin에 넣어두면 두 번째 할당이 살아 있는 슬롯의 객체를 집어온다.

payload가 `sing = system`, `name = "/bin/sh"`로 구조체를 재구성하고 `op_perform`이
`choir[i]->sing(choir[i])`를 호출한다.

2.35는 hook이 없고 safe-linking이 있지만 둘 다 해당되지 않는다. 대상이 애플리케이션
객체이고 freelist를 건드리지 않는다. 간접 분기가 정상 함수 진입점으로 가므로 CET도 무관하다.

```
python3 solve.py
python3 solve.py REMOTE HOST=... PORT=...
```
