---
status: todo
tags: [store]
---
# Use settings/web3For at the four remaining sites

## Goal
`settings/web3For(netId)` owns "a Web3 over the selected RPC", but these still call
`this.$provider.getWeb3(<selected rpc>.url)`:
- `store/txHashKeeper.js` (`getBlockNumber`)
- `store/application.js` (`getEncryptedNotes`)
- `modules/account/store/actions/checkExistAccount.js`
- `modules/account/store/actions/recoverAccountFromChain/getAccountFromAddress.js`

Done when each uses `rootGetters['settings/web3For'](netId)` and the locals that only fed
`getWeb3` are gone.
