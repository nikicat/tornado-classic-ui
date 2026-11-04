// Runs with plain node: node utils/blockRange.check.mjs
import assert from 'node:assert/strict'
import { retry } from './async.js'
import { fetchLogsInRanges, spanForParts, splitBlockRange } from './blockRange.js'

const fast = { delayMs: 0 }

// Splitting: inclusive bounds, no gaps or overlaps, last range clipped.
assert.deepEqual(splitBlockRange({ fromBlock: 10, toBlock: 21, maxRange: 5 }), [
  { fromBlock: 10, toBlock: 14 },
  { fromBlock: 15, toBlock: 19 },
  { fromBlock: 20, toBlock: 21 }
])
assert.deepEqual(splitBlockRange({ fromBlock: 10, toBlock: 21 }), [{ fromBlock: 10, toBlock: 21 }])
assert.deepEqual(splitBlockRange({ fromBlock: 7, toBlock: 7, maxRange: 5 }), [{ fromBlock: 7, toBlock: 7 }])
assert.deepEqual(splitBlockRange({ fromBlock: 8, toBlock: 7, maxRange: 5 }), [])
assert.throws(() => splitBlockRange({ fromBlock: 1, toBlock: 2, maxRange: 0 }), RangeError)
assert.equal(spanForParts({ fromBlock: 0, toBlock: 99 }, 20), 5)
assert.equal(spanForParts({ fromBlock: 0, toBlock: 100 }, 20), 6)
assert.equal(spanForParts({ fromBlock: 0, toBlock: 3 }, 20), 4)
assert.equal(spanForParts({ fromBlock: 5, toBlock: 3 }, 20), 1)

// Every block from fromBlock to toBlock is covered exactly once.
for (const [fromBlock, toBlock, maxRange] of [[0, 0, 1], [3, 1000, 7], [100, 4949 * 3 + 100, 4950]]) {
  const blocks = splitBlockRange({ fromBlock, toBlock, maxRange }).flatMap((r) => {
    assert.ok(r.toBlock - r.fromBlock + 1 <= maxRange)
    return Array.from({ length: r.toBlock - r.fromBlock + 1 }, (_, i) => r.fromBlock + i)
  })
  assert.deepEqual(blocks, Array.from({ length: toBlock - fromBlock + 1 }, (_, i) => fromBlock + i))
}

// fetchLogsInRanges: fetches each range in order and concatenates.
const asked = []
const logs = await fetchLogsInRanges({
  fromBlock: 1,
  toBlock: 10,
  maxRange: 4,
  fetchRange: async (range) => {
    asked.push(range)
    return [range.fromBlock, range.toBlock]
  }
})
assert.deepEqual(asked, [
  { fromBlock: 1, toBlock: 4 },
  { fromBlock: 5, toBlock: 8 },
  { fromBlock: 9, toBlock: 10 }
])
assert.deepEqual(logs, [1, 4, 5, 8, 9, 10])

// retry: fails twice, then succeeds.
let calls = 0
assert.equal(
  await retry(async () => {
    if (++calls < 3) throw new Error(`fail ${calls}`)
    return 'ok'
  }, fast),
  'ok'
)
assert.equal(calls, 3)

// retry: gives up after the limit with the last error.
calls = 0
await assert.rejects(
  retry(
    async () => {
      throw new Error(`fail ${++calls}`)
    },
    { ...fast, attempts: 4 }
  ),
  { message: 'fail 4' }
)
assert.equal(calls, 4)

// fetchLogsInRanges: a range that keeps failing rejects instead of looping.
calls = 0
await assert.rejects(
  fetchLogsInRanges({
    fromBlock: 0,
    toBlock: 1,
    fetchRange: async () => {
      calls++
      throw new Error('rpc down')
    }
  }),
  { message: 'rpc down' }
)
assert.equal(calls, 5)

console.log('blockRange: ok')
