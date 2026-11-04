// Returns the chain id given as the script's chain argument. Errors when it is not in supportedChains.
export function chainFromArgv(supportedChains) {
  const chain = Number(process.argv[3])
  if (!supportedChains.includes(chain)) {
    throw new Error(`Supported chain ids ${supportedChains.join(', ')}`)
  }
  return chain
}
