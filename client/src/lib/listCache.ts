// Stale-while-revalidate cache for the anonymous public lists (campaigns,
// organisations, elderly cases). The network always wins; the cache only lets
// a returning visitor paint the last known rows instead of a skeleton while
// the refresh is in flight.
//
// Public data only — never store anything from an authenticated RPC here.
// Reads and writes are best-effort: private browsing, a denied origin or a
// full quota must degrade to "no cache", never throw.

const DEFAULT_MAX_AGE_MS = 12 * 60 * 60 * 1000
/** One list page should stay small; larger payloads are simply not cached. */
const MAX_BYTES = 200_000

interface Envelope<T> {
  savedAt: number
  rows: T[]
}

/** Stable key from the filters that shaped the list. */
export function cacheKey(
  scope: string,
  ...parts: Array<string | number | boolean | null>
): string {
  return [
    'donate.cache.v1',
    scope,
    ...parts.map(part => (part === null ? '-' : String(part))),
  ].join(':')
}

export function readListCache<T>(
  key: string,
  maxAgeMs: number = DEFAULT_MAX_AGE_MS
): T[] | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Envelope<T>
    if (
      !parsed ||
      typeof parsed.savedAt !== 'number' ||
      !Array.isArray(parsed.rows)
    ) {
      return null
    }
    if (Date.now() - parsed.savedAt > maxAgeMs) {
      window.localStorage.removeItem(key)
      return null
    }
    return parsed.rows
  } catch {
    return null
  }
}

export function writeListCache<T>(key: string, rows: T[]): void {
  if (typeof window === 'undefined') return
  try {
    const payload = JSON.stringify({ savedAt: Date.now(), rows })
    if (payload.length > MAX_BYTES) return
    window.localStorage.setItem(key, payload)
  } catch {
    // Storage denied or full — the cache is an optimisation, not a contract.
  }
}
