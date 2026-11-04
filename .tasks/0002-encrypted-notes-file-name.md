---
status: todo
tags: [events-cache]
---
# Give the encrypted-notes file name one owner

## Goal
`encrypted_notes_<netId>.json` is spelled by hand by its writer
(`scripts/updateEncryptedEvents.js`), its zipper (`scripts/updateZip.js`) and its reader
(`store/application.js`, `getEncryptedNotes`). Done when an `encryptedNotesFile(netId)` beside
`eventsCacheFile` in `constants/eventsCache.js` is used at all three.
