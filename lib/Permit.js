// EIP-712 typed data of a TORN token permit, for eth_signTypedData_v4
const EIP712Domain = [
  { name: 'name', type: 'string' },
  { name: 'version', type: 'string' },
  { name: 'chainId', type: 'uint256' },
  { name: 'verifyingContract', type: 'address' }
]

const Permit = [
  { name: 'owner', type: 'address' },
  { name: 'spender', type: 'address' },
  { name: 'value', type: 'uint256' },
  { name: 'nonce', type: 'uint256' },
  { name: 'deadline', type: 'uint256' }
]

function permitTypedData({ chainId, verifyingContract, owner, spender, value, nonce, deadline }) {
  return {
    types: { EIP712Domain, Permit },
    domain: { name: 'TornadoCash', version: '1', chainId, verifyingContract },
    primaryType: 'Permit',
    message: { owner, spender, value, nonce, deadline }
  }
}

module.exports = { permitTypedData }
