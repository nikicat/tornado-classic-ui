// Returns the fields of a `tornado-<currency>-<amount>-<netId>-<hexNote>` note, or of its prefix, for which
// hexNote is undefined. Fields are strings.
export function splitNote(note) {
  const [tag, currency, amount, netId, hexNote] = note.split('-')

  return { tag, currency, amount, netId, hexNote }
}

// Returns the `tornado-<currency>-<amount>-<netId>` prefix that splitNote reads back.
export function formatNotePrefix({ currency, amount, netId }) {
  return `tornado-${currency}-${amount}-${netId}`
}

// Returns the `tornado-<currency>-<amount>-<netId>-<hexNote>` note that splitNote reads back, or the bare
// prefix when hexNote is undefined.
export function formatNote({ currency, amount, netId, hexNote }) {
  const prefix = formatNotePrefix({ currency, amount, netId })
  return hexNote === undefined ? prefix : `${prefix}-${hexNote}`
}
