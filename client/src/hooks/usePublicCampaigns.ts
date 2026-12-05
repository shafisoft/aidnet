'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { publicCampaignService } from '@/services/PublicCampaignService'
import { cacheKey, readListCache, writeListCache } from '@/lib/listCache'
import type { PublicCampaignFilters, PublicCampaignSummary } from '@/types'

/** Must match the SQL-side default page size in get_public_campaigns. */
const DEFAULT_PAGE_SIZE = 24

export function usePublicCampaigns(filters: PublicCampaignFilters = {}) {
  // `false` must mean "no zakat filter" (show everything), not "exclude
  // zakat campaigns" — the RPC only filters when the arg is non-null.
  const zakat = filters.zakat ? true : null
  const org = filters.org ?? null
  const limit = filters.limit ?? null
  // hasMore is inferred: a full page came back, so another may exist. One
  // extra empty fetch on an exact multiple is the accepted cost.
  const pageSize = filters.limit ?? DEFAULT_PAGE_SIZE
  const key = cacheKey('publicCampaigns', zakat ? 'zakat' : 'all', org, limit)

  const [campaigns, setCampaigns] = useState<PublicCampaignSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const nextOffsetRef = useRef(0)
  // Which filter key the rows on screen belong to. Only a matching key lets
  // a refresh run invisibly; a filter change shows the skeleton again.
  const shownKeyRef = useRef<string | null>(null)

  // Seed from the last successful fetch for these filters. Runs in an effect
  // (not in useState) so the first client render still matches the baked
  // HTML — hydration must never depend on localStorage. The RPC below always
  // revalidates and replaces the rows.
  useEffect(() => {
    const cached = readListCache<PublicCampaignSummary>(key) ?? []
    if (cached.length === 0) return
    shownKeyRef.current = key
    setCampaigns(cached)
    nextOffsetRef.current = cached.length
    setHasMore(cached.length === pageSize)
    setLoading(false)
  }, [key, pageSize])

  const load = useCallback(async () => {
    const hasVisibleRows = shownKeyRef.current === key
    // A seeded list is already readable: refresh silently, never flash a
    // skeleton over content the visitor can see.
    if (!hasVisibleRows) setLoading(true)
    try {
      const { data, error: err } =
        await publicCampaignService.getPublicCampaigns({
          zakat,
          org,
          limit,
        })
      if (err) {
        // A transient failure must not blank a readable list; only surface
        // the error when there is nothing else to show.
        if (!hasVisibleRows) {
          setError(err)
          setCampaigns([])
          setHasMore(false)
        }
      } else {
        const rows = (data as PublicCampaignSummary[]) ?? []
        shownKeyRef.current = key
        setCampaigns(rows)
        nextOffsetRef.current = rows.length
        setHasMore(rows.length === pageSize)
        setError(null)
        writeListCache(key, rows)
      }
    } catch {
      if (!hasVisibleRows) {
        setError('Failed to load campaigns')
        setCampaigns([])
        setHasMore(false)
      }
    } finally {
      setLoading(false)
    }
  }, [zakat, org, limit, pageSize, key])

  const loadMore = useCallback(async () => {
    if (loading || loadingMore || !hasMore) return
    setLoadingMore(true)
    try {
      const offset = nextOffsetRef.current
      const { data, error: err } =
        await publicCampaignService.getPublicCampaigns({
          zakat,
          org,
          limit,
          offset,
        })
      if (err) {
        setError(err)
        setHasMore(false)
      } else {
        const rows = (data as PublicCampaignSummary[]) ?? []
        setCampaigns(prev => [...prev, ...rows])
        nextOffsetRef.current = offset + rows.length
        setHasMore(rows.length === pageSize)
      }
    } catch {
      setError('Failed to load campaigns')
      setHasMore(false)
    } finally {
      setLoadingMore(false)
    }
  }, [zakat, org, limit, pageSize, loading, loadingMore, hasMore])

  useEffect(() => {
    load()
  }, [load])

  return {
    campaigns,
    loading,
    loadingMore,
    hasMore,
    error,
    refetch: load,
    loadMore,
  }
}
