---
status: todo
tags: [notes]
---
# Drop formatNote's unused bare-prefix branch

## Goal
`formatNote` in `utils/note.js` returns the bare prefix when `hexNote` is undefined, but its
only caller (`Withdraw.vue`) always has a validated hex part. Done when it always appends
`-<hexNote>`, its doc loses that clause, and `utils/note.check.mjs` drops the matching lines.
