'use client'

import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useTranslation } from 'react-i18next'
import { Check, X } from 'lucide-react'
import { AppLayout } from '@/components/layout/AppLayout'
import { usePublicCampaigns } from '@/hooks/usePublicCampaigns'
import { CampaignCard } from '@/components/campaign/CampaignCard'
import { CampaignGridSkeleton } from '@/components/campaign/CampaignCardSkeleton'
import { Skeleton } from '@/components/ui/loading'
import { ElderlyCaseCard } from '@/components/sponsorship/ElderlyCaseCard'
import { GetInvolved } from '@/components/marketing/GetInvolved'
import { isUuid } from '@/hooks/useQueryParam'
import { usePageTitle } from '@/hooks/usePageTitle'
import { elderlyService } from '@/services/ElderlyService'
import type { PublicElderlyCaseSummary } from '@/types'

function CampaignsContent() {
  const { t } = useTranslation()
  const router = useRouter()
  const searchParams = useSearchParams()
  const zakatParam = searchParams.get('zakat')
  const orgParam = searchParams.get('org')

  const zakat = zakatParam === 'true'
  const org = orgParam && isUuid(orgParam) ? orgParam : null

  usePageTitle(t('campaigns.pageTitle'))
  const { campaigns, loading, loadingMore, hasMore, error, loadMore } =
    usePublicCampaigns({ zakat, org })
  const [elderlyCases, setElderlyCases] = useState<PublicElderlyCaseSummary[]>(
    []
  )

  useEffect(() => {
    if (org) return
    let active = true
    void elderlyService.getPublicCases(8, 0, zakat).then(res => {
      if (active && !res.error) setElderlyCases(res.data ?? [])
    })
    return () => {
      active = false
    }
  }, [zakat, org])
  // The org filter arrives as an id with no name attached; the campaign
  // rows carry their org_name, so the active-filter pill can name it.
  const orgName = campaigns[0]?.org_name

  const buildHref = (nextZakat: boolean) => {
    const params = new URLSearchParams()
    if (nextZakat) params.set('zakat', 'true')
    if (org) params.set('org', org)
    const qs = params.toString()
    return qs ? `/campaigns?${qs}` : '/campaigns'
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm font-medium text-muted-foreground">
            {t('campaigns.filter')}
          </span>
          {/* Real toggle button (aria-pressed) rather than a link styled
                as a checkbox — the state must be announced to assistive
                tech; the URL still updates for shareable deep links. */}
          <button
            type="button"
            aria-pressed={zakat}
            onClick={() => router.push(buildHref(!zakat))}
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
              zakat
                ? 'border-success bg-success text-white hover:bg-success/90'
                : 'border-border bg-card text-foreground hover:border-primary hover:text-primary'
            }`}
          >
            <span
              aria-hidden="true"
              className={`flex h-4 w-4 items-center justify-center rounded-sm border ${
                zakat
                  ? 'border-white bg-transparent'
                  : 'border-muted-foreground'
              }`}
            >
              {zakat && <Check className="h-3 w-3" strokeWidth={3} />}
            </span>
            {t('campaigns.zakatEligible')}
          </button>
          {org && orgName && (
            <Link
              href="/campaigns"
              aria-label={t('campaigns.clearOrgFilter')}
              className="inline-flex items-center gap-2 rounded-full border border-primary bg-primary px-4 py-1.5 text-sm font-medium text-white hover:bg-primary/90"
            >
              {t('campaigns.orgFilter', { name: orgName })}
              <X className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
            </Link>
          )}
          {zakat && (
            <Link
              href="/campaigns"
              className="text-sm text-muted-foreground hover:text-foreground hover:underline"
            >
              {t('campaigns.clearFilter')}
            </Link>
          )}
        </div>
        {!loading && !error && campaigns.length > 0 && (
          <p className="text-sm text-muted-foreground" role="status">
            {t('campaigns.showingCount', { count: campaigns.length })}
          </p>
        )}
      </div>
      {zakat && (
        <p className="-mt-4 text-sm text-muted-foreground">
          {t('campaigns.zakatHint')}
        </p>
      )}

      {loading && (
        <CampaignGridSkeleton
          count={8}
          label={t('campaigns.loading')}
          gridClassName="grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
        />
      )}

      {error && (
        <div className="py-12 text-center text-destructive" role="alert">
          {t('campaigns.error')}
        </div>
      )}

      {!org && elderlyCases.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-baseline justify-between">
            <h2 className="text-xl font-semibold text-foreground">
              {t('nav.sponsorships')}
            </h2>
            <Link
              href="/sponsorships"
              className="text-sm font-medium text-primary hover:underline"
            >
              {t('campaigns.viewAll')}
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {elderlyCases.map(item => (
              <ElderlyCaseCard key={item.id} item={item} />
            ))}
          </div>
        </section>
      )}

      {!loading && !error && campaigns.length === 0 && (
        <div className="space-y-6 py-12">
          {zakat && (
            <p className="text-center text-muted-foreground">
              {t('campaigns.emptyZakat')}
            </p>
          )}
          {org && (
            <p className="text-center text-muted-foreground">
              {t('campaigns.emptyOrg')}
            </p>
          )}
          {(zakat || org) && (
            <div className="flex flex-col items-center gap-3">
              <Link
                href="/org/request"
                className="inline-block rounded-md bg-primary px-6 py-2.5 text-sm font-medium text-white hover:bg-primary/90"
              >
                {t('getInvolved.orgsCta')}
              </Link>
              <Link
                href="/campaigns"
                className="text-sm text-muted-foreground hover:text-foreground hover:underline"
              >
                {t('campaigns.clearFilters')}
              </Link>
            </div>
          )}
          {!zakat && !org && <GetInvolved />}
        </div>
      )}

      {!loading && !error && campaigns.length > 0 && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {campaigns.map(c => (
              <CampaignCard key={c.id} campaign={c} />
            ))}
          </div>
          {hasMore && (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={loadMore}
                disabled={loadingMore}
                className="rounded-md border border-primary px-6 py-2.5 text-sm font-medium text-primary hover:bg-primary/10 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loadingMore
                  ? t('campaigns.loadingMore')
                  : t('campaigns.loadMore')}
              </button>
            </div>
          )}
        </div>
      )}
    </>
  )
}

export default function CampaignsPage() {
  const { t } = useTranslation()
  return (
    <AppLayout>
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold text-foreground">
            {t('campaigns.title')}
          </h1>
          <Link
            href="/"
            className="shrink-0 whitespace-nowrap font-medium text-primary hover:text-primary"
          >
            {t('common.backHome')}
          </Link>
        </div>

        <Suspense
          fallback={
            // The export has no search params, so this fallback IS the first
            // paint: the real title above is already in the HTML, and the
            // filter row + cards keep their final geometry.
            <>
              <div className="flex flex-wrap items-center gap-3">
                <Skeleton className="h-4 w-14" />
                <Skeleton className="h-8 w-36 rounded-full" />
              </div>
              <CampaignGridSkeleton
                count={8}
                label={t('campaigns.loading')}
                gridClassName="grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
              />
            </>
          }
        >
          <CampaignsContent />
        </Suspense>
      </div>
    </AppLayout>
  )
}
