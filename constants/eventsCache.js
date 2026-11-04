// Imports nothing, so the node scripts in scripts/ can load it too.

// IndexedDB store that records, for each events store, the last block it holds.
export const LAST_EVENTS_STORE = 'lastEvents'

// IndexedDB store of the relayer registry events, keyed by ensName.
export const REGISTER_EVENTS_STORE = 'register_events'

// Networks whose native-currency pool events ship in static/events.
export const EVENTS_CACHE_CHAINS = [1, 56]

// Names one pool's events cache: its IndexedDB store and the base of its static files.
export function eventsCacheName({ type, currency, amount }) {
  return `${type.toLowerCase()}s_${currency}_${amount}`
}

// Returns the name of one pool's events file in static/events, before zipping.
export function eventsCacheFile(pool) {
  return `${eventsCacheName(pool)}.json`
}
