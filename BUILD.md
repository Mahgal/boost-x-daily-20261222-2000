# Build

No dependencies and no build step. The entry program is `main.ts`
at the repository root, written for Node 22 using only the standard
library and no network access.

Run it the way the bounty harness does:

```sh
mkdir -p out
MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts
```

It audits `POSTS.json` (one account, distinct post ids, snowflake
timestamps inside the 2026-12-22T20:00:00Z to 2026-12-23T20:00:00Z
window) and copies the file into the output directory byte for
byte. Running it twice produces identical output bytes and exit
code 0 both times; a malformed list exits non-zero with the reason
on stderr.
