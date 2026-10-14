# Saint Vespers and the Copper Choir

`vespers` — amd64, PIE, Full RELRO, canary, SHSTK, IBT. glibc 2.35
(Ubuntu GLIBC 2.35-0ubuntu3.14). Original C source was shipped with the challenge.

`op_retire` frees the transcript and the object, then writes `c->active = 0` into the
freed chunk. `choir[idx]` and `c->transcript` are never cleared, and the write lands at
`+0x50`, missing tcache's `next` and `key`. `op_restore` sets `active` back to 1, so the
freed object passes every check again.

`sizeof(chorister_t)` is `0x58` and the transcript length is caller-chosen in
`1..0x1000`, so a `0x58` transcript shares the `0x60` bin with an object. One `recruit`
allocates twice from that bin: the first becomes the new object, the second becomes a
buffer whose contents are fully attacker-supplied. With two freed objects in the bin, the
second allocation lands on an object that is still attached to a live slot.

The payload rebuilds the struct with `sing = system` and `name = "/bin/sh"`, then
`op_perform` calls `choir[i]->sing(choir[i])`.

2.35 removed the hooks and added safe-linking, but neither applies here — the target is
an application object, and the freelist is never modified. CET does not interfere either,
since the indirect branch lands on a real function entry.

```
python3 solve.py                      # local
python3 solve.py REMOTE HOST=... PORT=...
```
