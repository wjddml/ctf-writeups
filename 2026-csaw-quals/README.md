# CSAW CTF 2026 Quals

pwn 3문제. 전부 glibc 힙 UAF이고 골격이 같다. tcache 상한을 넘는 크기로 해제해
unsorted bin에서 `main_arena`를 누수하고, 해제된 객체를 다시 할당해 함수 포인터를 덮는다.

| 문제 | glibc | 버그 | 착지점 |
|---|---|---|---|
| [diamond-dogs](./diamond-dogs) | 2.31 | 해제 후 포인터 미삭제 — 객체·버퍼 양쪽 | 객체 안의 함수 포인터 |
| [hells-bells](./hells-bells) | 2.31 | 해제된 청크를 가리키는 편집 경로 | tcache fd → `__free_hook` |
| [saint-vespers](./saint-vespers) | 2.35 | 해제된 객체의 필드를 다시 쓰는 경로 | 재할당된 객체의 `sing` |

글: https://wjddml.github.io/writeups/csaw-2026-heap/

바이너리와 동봉된 `libc`/`ld`는 포함하지 않는다.
