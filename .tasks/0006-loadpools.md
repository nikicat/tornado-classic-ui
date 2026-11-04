---
status: todo
tags: [events]
---
# Replace getPool + updatePools with one loadPools

## Goal
`store/txHashKeeper.js` (`getInstances`) and
`modules/account/store/actions/decryptNotes/encryptFormatTx.js` both build
`{ ...fields, ...getPool(fields) }` per key and then call `updatePools`, which doesn't use
its receiver. Done when one `EventsFactory.loadPools(fieldsByKey)` builds the records,
updates every pool and returns the map, and `getPool`/`updatePools` are gone.
