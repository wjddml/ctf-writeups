# Hell's Bells

`thermite-charge` — amd64, PIE, Full RELRO, no canary. glibc 2.31.

No objects, only byte buffers, so there is no function pointer to overwrite. Instead
`rewire` writes into a slot without checking whether the chunk was freed, using the
original allocation size as the length. That overwrites tcache's `next` directly.

glibc 2.31 has no safe-linking and still has `__free_hook`, so one poisoned fd is enough.

- leak: `0x500` charge → unsorted bin → `inspect`
- poison: free two `0x20` chunks, `rewire` the head one's fd to `__free_hook`
- allocate twice: first returns the real chunk (holds `/bin/sh`), second returns `__free_hook` (write `system`)
- `defuse` the slot holding `/bin/sh`

Two freed chunks are the minimum: `tcache_get` only runs while `counts[idx] > 0`, so with
one freed chunk the second allocation never follows the poisoned link.

```
python3 solve.py                      # local
python3 solve.py REMOTE HOST=... PORT=...
```
