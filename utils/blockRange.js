import { retry } from './async.js'

// Splits the inclusive block range [fromBlock, toBlock] into ascending inclusive ranges of at most
// maxRange blocks, with no gaps or overlaps. Returns one range when maxRange is unset, none when
// fromBlock > toBlock.
export function splitBlockRange({ fromBlock, toBlock, maxRange = Infinity }) {
  if (!(maxRange >= 1)) {
    throw new RangeError(`maxRange must be at least 1, got ${maxRange}`)
  }
  const ranges = []
  for (let from = fromBlock; from <= toBlock; from += maxRange) {
    ranges.push({ fromBlock: from, toBlock: Math.min(from + maxRange - 1, toBlock) })
  }
  return ranges
}

// Returns the block span that splits the inclusive range [fromBlock, toBlock] into at most `parts`
// ranges, or into one range when it has no more than `parts` blocks.
export function spanForParts({ fromBlock, toBlock }, parts) {
  const blocks = toBlock - fromBlock + 1
  return Math.max(1, blocks > parts ? Math.ceil(blocks / parts) : blocks)
}

// Returns the logs of the inclusive block range [fromBlock, toBlock] in block order, asking
// fetchRange({ fromBlock, toBlock }) for at most maxRange blocks at a time (all of them when unset).
// Retries each request as retry does. Errors when a request still fails.
export async function fetchLogsInRanges({ fromBlock, toBlock, maxRange, fetchRange }) {
  let logs = []
  for (const range of splitBlockRange({ fromBlock, toBlock, maxRange })) {
    logs = logs.concat(await retry(() => fetchRange(range)))
  }
  return logs
}
