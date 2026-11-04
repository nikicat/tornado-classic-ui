---
status: todo
tags: [notes]
---
# One rule for validating a note's hex part

## Goal
The hex part of a pasted note is checked three times, two ways:
`!note || note.length < 126 || !isHexStrict(note)` in `components/withdraw/Withdraw.vue`
(pasted-note handler) and `pages/compliance.vue`, and `note.length !== 126` in
`Withdraw.vue`'s second check. Done when one `isValidHexNote(hexNote)` beside `splitNote` in
`utils/note.js` is used at all three sites.

## Next
Decide which of the two rules is right (exact length 126 vs at least 126, plus hex check),
add the helper with a case in `utils/note.check.mjs`, switch the three sites.
