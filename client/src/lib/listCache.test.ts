import { beforeEach, describe, expect, it, vi } from 'vitest'
import { cacheKey, readListCache, writeListCache } from './listCache'

const KEY = cacheKey('publicCampaigns', 'all', null, 12)

describe('listCache', () => {
  beforeEach(() => {
    window.localStorage.clear()
    vi.restoreAllMocks()
  })

  it('builds a stable, versioned key from the filters', () => {
    expect(KEY).toBe('donate.cache.v1:publicCampaigns:all:-:12')
    expect(cacheKey('publicOrgs')).toBe('donate.cache.v1:publicOrgs')
  })

  it('round-trips rows through localStorage', () => {
    writeListCache(KEY, [{ id: 'a' }, { id: 'b' }])
    expect(readListCache<{ id: string }>(KEY)).toEqual([
      { id: 'a' },
      { id: 'b' },
    ])
  })

  it('misses when nothing was cached', () => {
    expect(readListCache(KEY)).toBeNull()
  })

  it('expires entries older than the TTL and removes them', () => {
    writeListCache(KEY, [{ id: 'a' }])
    const raw = JSON.parse(window.localStorage.getItem(KEY)!)
    window.localStorage.setItem(
      KEY,
      JSON.stringify({ ...raw, savedAt: Date.now() - 13 * 60 * 60 * 1000 })
    )

    expect(readListCache(KEY)).toBeNull()
    expect(window.localStorage.getItem(KEY)).toBeNull()
  })

  it('ignores corrupt JSON instead of throwing', () => {
    window.localStorage.setItem(KEY, '{not json')
    expect(readListCache(KEY)).toBeNull()
  })

  it('ignores envelopes with an unexpected shape', () => {
    window.localStorage.setItem(KEY, JSON.stringify({ rows: 'nope' }))
    expect(readListCache(KEY)).toBeNull()
  })

  it('skips payloads above the size cap', () => {
    const huge = Array.from({ length: 4000 }, (_, i) => ({
      id: `${i}`,
      text: 'x'.repeat(100),
    }))
    writeListCache(KEY, huge)
    expect(window.localStorage.getItem(KEY)).toBeNull()
  })

  it('degrades to a miss when storage access throws', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('denied')
    })
    expect(() => writeListCache(KEY, [{ id: 'a' }])).not.toThrow()
    expect(readListCache(KEY)).toBeNull()
  })
})
