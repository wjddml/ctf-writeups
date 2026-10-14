# Hell's Bells

`thermite-charge` — amd64, PIE, Full RELRO, no canary. glibc 2.31.

객체가 없고 바이트 버퍼만 다루므로 덮을 함수 포인터가 없다. 대신 `rewire`가 해제
여부를 검사하지 않고 원래 할당 크기만큼 쓴다. 그 자리가 tcache `next`다.

glibc 2.31은 safe-linking이 없고 `__free_hook`이 남아 있어 fd를 한 번 덮는 것으로 끝난다.

- 누수: `0x500` charge → unsorted bin → `inspect`
- 포이즈닝: `0x20` 청크 둘을 해제하고 head의 fd를 `__free_hook`으로 `rewire`
- 두 번 할당: 첫 번째는 실제 청크(`/bin/sh`), 두 번째가 `__free_hook`(`system` 기록)
- `/bin/sh`를 들고 있는 슬롯을 `defuse`

청크 두 개가 최소 조건이다. `tcache_get`은 `counts[idx] > 0`일 때만 호출되므로,
하나만 해제하면 두 번째 할당이 포이즈닝된 링크를 따라가지 않는다.

```
python3 solve.py
python3 solve.py REMOTE HOST=... PORT=...
```
