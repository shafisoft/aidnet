'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { publicOrgService, type PublicOrg } from '@/services/PublicOrgService'
import { cacheKey, readListCache, writeListCache } from '@/lib/listCache'

const CACHE_KEY = cacheKey('publicOrgs')

export function usePublicOrgs() {
  const [orgs, setOrgs] = useState<PublicOrg[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  // True once a readable list is on screen (from the cache or the RPC).
  const shownRef = useRef(false)

  // Seed from the last successful fetch; runs in an effect so the first
  // client render still matches the baked HTML. The RPC always revalidates.
  useEffect(() => {
    const cached = readListCache<PublicOrg>(CACHE_KEY) ?? []
    if (cached.length === 0) return
    shownRef.current = true
    setOrgs(cached)
    setLoading(false)
  }, [])

  const loadOrgs = useCallback(async () => {
    // A seeded list is already readable: refresh silently.
    if (!shownRef.current) setLoading(true)
    try {
      const { data, error: rpcError } = await publicOrgService.getPublicOrgs()
      if (rpcError) {
        // Keep a readable list on a transient failure; only surface the error
        // when there is nothing else to show.
        if (!shownRef.current) {
          setError(rpcError)
          setOrgs([])
        }
      } else {
        const rows = (data ?? []) as PublicOrg[]
        shownRef.current = true
        setOrgs(rows)
        setError(null)
        writeListCache(CACHE_KEY, rows)
      }
    } catch {
      if (!shownRef.current) {
        setError('Failed to load organizations')
        setOrgs([])
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadOrgs()
  }, [loadOrgs])

  return { orgs, loading, error, refetch: loadOrgs }
}
