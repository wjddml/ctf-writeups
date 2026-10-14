# CSAW CTF 2026 Quals

Three pwn challenges, all glibc heap UAF with the same skeleton: free past the tcache
ceiling to leak `main_arena` through a stale pointer, then reclaim a freed object to
overwrite a function pointer.

| challenge | glibc | bug | landing site |
|---|---|---|---|
| [diamond-dogs](./diamond-dogs) | 2.31 | freed pointers never cleared, on both the object and the buffer path | function pointer inside the object |
| [hells-bells](./hells-bells) | 2.31 | edit path reachable through a freed chunk | tcache fd → `__free_hook` |
| [saint-vespers](./saint-vespers) | 2.35 | fields written after the object is freed | `sing` on a reclaimed object |

Write-up: [CSAW CTF 2026 Quals — Three glibc Heap Challenges](https://wjddml.github.io/en/writeups/csaw-2026-heap/)

Binaries and the bundled `libc`/`ld` are not included.
