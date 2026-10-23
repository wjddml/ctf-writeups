# Homemaker

`homemaker` — amd64, PIE, Full RELRO, canary, SHSTK·IBT 선언, stripped.

천공카드 컨셉이라 텍스트 명령이 아니라 프레임을 보낸다.

```
1b 5b | len(2 BE) | payload[len] | crc8 | 1b 5c
```

CRC-8은 다항식 `0x2f`, 초기값 0, 반사 없음. opcode 1 인증(키 `0x1337c35f`, 길이 정확히 5)을
통과하면 `capacity = 0x100`이 세워져 비로소 쓰기가 가드를 넘는다.

카드 쓰기 핸들러에 off-by-one이 있다. `n = len - 1`인데 가드가 `capacity < n`이고 루프가
`i <= n`이라 `len`바이트를 쓴다. `len = 0x101`이면 `data[0x100]`, 즉 `capacity`의 하위
바이트가 넘친다.

넘치는 바이트의 출처가 **프레임의 CRC**다. 페이로드 한 자리를 자유 변수로 두고 256가지를
시도하면 CRC를 원하는 값으로 맞출 수 있다. 무결성 검사용 값이 공격자가 지정하는 한 바이트
쓰기로 뒤집힌다.

`capacity`를 `0x1ff`로 늘리면 읽기가 카나리·saved rbp·리턴 주소를 함께 뱉고, 같은 경로로
리턴 주소를 덮는다. 덮을 때 `capacity`를 복원하지 않으면 응답 함수의 길이 가드에 걸려
크래시 없이 무응답이 된다.

`/bin/sh`는 스택 대신 BSS를 쓴다. 읽기 명령이 카드를 `PIE + 0x4065`로 복사하므로, 마지막
opcode 4의 응답이 덮는 3바이트를 피해 카드 안에서 8바이트 뒤에 둔다. `system`이 임포트에
있는 것은 opcode 5 핸들러가 그것을 호출하기 때문이다.

```
python3 exploit.py
python3 exploit.py REMOTE HOST=... PORT=...
```
