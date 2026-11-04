// Runs with plain node: node utils/note.check.mjs
import assert from 'node:assert/strict'
import { formatNote, formatNotePrefix, splitNote } from './note.js'

const fields = { currency: 'eth', amount: '0.1', netId: '1' }
const prefix = formatNotePrefix(fields)

// Format, then split, gives the same fields, and a bare prefix has no hex part.
assert.deepEqual(splitNote(prefix), { tag: 'tornado', ...fields, hexNote: undefined })

// A full note formats and splits back to the same fields, and starts with the prefix.
const hexNote = `0x${'ab'.repeat(62)}`
const note = formatNote({ ...fields, hexNote })
assert.deepEqual(splitNote(note), { tag: 'tornado', ...fields, hexNote })
assert.ok(note.startsWith(`${prefix}-`))

// Without a hex part, formatNote gives the bare prefix.
assert.equal(formatNote(fields), prefix)

// An empty string, which callers pass for a missing prefix, gives empty or undefined fields.
assert.deepEqual(splitNote(''), {
  tag: '',
  currency: undefined,
  amount: undefined,
  netId: undefined,
  hexNote: undefined
})

console.log('note: ok')
