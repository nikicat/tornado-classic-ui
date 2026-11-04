---
status: todo
tags: [store]
---
# Merge cleanEncryptedTxs and cleanTxs

## Goal
In `store/txHashKeeper.js` both actions drop failed txs, load the pools and mark spent notes,
differing only in which store they read. Done when one `cleanTxs({ storeType })` replaces
them and `components/Txs.vue` dispatches it per store.
