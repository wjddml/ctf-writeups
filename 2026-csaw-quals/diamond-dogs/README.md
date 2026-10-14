# Diamond Dogs

`guard-dog` — amd64, No PIE, Partial RELRO, no canary. glibc 2.31.

전역 배열 둘. `dogs`는 `+0x18`에 함수 포인터를 둔 객체, `notes`는 바이트 버퍼.
두 해제 경로 모두 포인터를 지우지 않는다.

핵심은 두 할당 경로의 쓰기 길이가 다르다는 점이다. `adopt`은 `0x18`바이트만 읽고
`+0x17`을 0으로 덮어 함수 포인터에 닿지 못한다. `file_note`는 요청한 크기만큼 전부
읽는다. 둘 다 청크 크기 `0x30`으로 같은 tcache bin을 쓰므로, 해제된 dog을 note로
다시 받으면 `+0x18`까지 쓸 수 있다.

- 누수: `0x500` note → `0x510` 청크 → unsorted bin → `read_note`가 `write`로 fd 출력
- 탈취: `release` 후 `file_note`로 재할당, `+0x18`에 `system`, `command` 호출

객체 포인터가 첫 인자로 들어가므로 `name`에 `/bin/sh`를 넣으면 된다.

```
python3 solve.py
python3 solve.py REMOTE HOST=... PORT=...
```
