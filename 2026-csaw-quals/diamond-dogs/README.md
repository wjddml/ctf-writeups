# Diamond Dogs

`guard-dog` — amd64, No PIE, Partial RELRO, no canary. glibc 2.31.

Two managed arrays: `dogs` holds objects with a function pointer at `+0x18`, `notes`
holds plain byte buffers. Both free paths leave their pointer in place.

The two allocation paths write different amounts. `adopt` reads `0x18` bytes and zeroes
`+0x17`, so it cannot reach the function pointer. `file_note` reads the full requested
size. Both `malloc(0x20)` calls land in the same `0x30` tcache bin, so a freed dog
reclaimed as a note is writable all the way to `+0x18`.

- leak: `0x500` note → `0x510` chunk → unsorted bin → `read_note` emits the fd through `write`
- hijack: `release` a dog, reclaim it with `file_note`, set `+0x18` to `system`, call `command`

The object pointer is passed as the first argument, so `name` holding `/bin/sh` is enough.

```
python3 solve.py                      # local
python3 solve.py REMOTE HOST=... PORT=...
```
