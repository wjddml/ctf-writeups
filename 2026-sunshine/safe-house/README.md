# Safe House

`service` — amd64, No PIE, Full RELRO, no canary, SHSTK·IBT 선언.

`socketpair` 후 `fork`로 CLI(부모)와 금고(자식)가 갈리고 양쪽이 fd 3으로 서로를 본다.
부모에만 seccomp이 걸려 `open`도 `execve`도 없고, `flag.txt` fd는 자식이 들고 있다.
그래서 목표가 셸이 아니라 자식에게 올바른 요청을 보내는 것이 된다.

프로토콜은 `[opcode:1][len:2 BE][pad:1]` 헤더와 페이로드를 각각 XOR로 덮는다. 키는
`fork` 전에 부모 pid 해시로 만들어 양쪽이 공유하고 매 실행 달라진다.

두 버그를 엮는다.

- op 3 핸들러가 `(int)idx < 0x10`으로 상한만 본다. 시스템 슬롯이 public 바로 앞 4칸이라
  인덱스 `-4`가 `flag.txt` 슬롯이고, 자식이 `pread`로 읽어 응답한다.
- CLI `SUBMIT`이 64바이트 버퍼에 최대 255바이트를 읽는다. 리턴 주소까지 72바이트.

키를 역산하는 대신 인코딩 함수 `FUN_00401d50`을 ROP로 직접 부른다. `pop rdx` 가젯이
없어 `strlen("sh> ")`로 `rdx = 4`를 만들고, 페이로드는 CLI `NOTE`로 BSS에 미리 깔아둔다.
응답은 수신 함수 `FUN_00401f70`을 이어 붙여 받는데, 그 함수가 직전 요청의 응답을
집어가므로 인자로 넘기는 op 번호에는 의미가 없다.

```
python3 exploit.py
python3 exploit.py REMOTE HOST=... PORT=...
```

`leak.py`는 XOR 키를 덤프해 패킷을 직접 조립하려던 경로다. 최종 풀이에는 쓰이지 않지만
`strlen` → `mov rdx,rax` 조합이 거기서 나왔다.

```
python3 leak.py
```
