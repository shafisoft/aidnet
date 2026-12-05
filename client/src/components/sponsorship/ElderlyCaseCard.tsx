'use client'

import Link from 'next/link'
import { useTranslation } from 'react-i18next'
import type { PublicElderlyCaseSummary } from '@/types'

interface ElderlyCaseCardProps {
  item: PublicElderlyCaseSummary
}

export function ElderlyCaseCard({ item }: ElderlyCaseCardProps) {
  const { t } = useTranslation()
  const remaining = Math.max(0, item.monthly_target - item.committed_amount)
  const pct = Math.min(
    100,
    Math.round((item.committed_amount / Math.max(1, item.monthly_target)) * 100)
  )
  const isFull = item.status === 'fully_sponsored' || remaining <= 0

  return (
    <Link
      href={`/sponsorships/detail?id=${encodeURIComponent(item.id)}`}
      className="group flex flex-col justify-between rounded-xl border border-border bg-card p-5 shadow-sm transition hover:border-primary/40 hover:shadow-md"
    >
      <div>
        {/* Wrap instead of forcing a row: at 4-column widths the Bangla
            badges alone are ~210px, so a non-wrapping row squeezes the name
            into a sliver. Badges drop below the name only when they must. */}
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-lg font-semibold text-foreground group-hover:text-primary">
              {item.display_name}
              {item.age ? `, ${item.age}` : ''}
            </h3>
            <p className="text-xs text-muted-foreground">{item.area}</p>
          </div>
          <div className="flex flex-wrap gap-1.5 sm:shrink-0 sm:justify-end">
            {item.is_zakat_eligible && (
              <span className="rounded-full bg-success/15 px-2.5 py-0.5 text-xs font-medium text-success">
                {t('sponsorships.zakatEligible')}
              </span>
            )}
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                isFull
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
              }`}
            >
              {isFull
                ? t('sponsorships.covered')
                : t('sponsorships.needsSponsor')}
            </span>
          </div>
        </div>

        <p className="mt-3 line-clamp-3 text-sm text-muted-foreground">
          {item.story}
        </p>
      </div>

      <div className="mt-5 space-y-2 border-t border-border pt-3">
        <div className="flex items-baseline justify-between text-sm">
          <span className="font-semibold text-foreground">
            {t('sponsorships.perMonth', {
              amount: item.monthly_target.toLocaleString(),
            })}
          </span>
          <span className="text-xs text-muted-foreground">
            {t('sponsorships.sponsorCount', { count: item.sponsor_count })}
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{ width: `${pct}%` }}
          />
        </div>
        <p className="text-xs text-muted-foreground">
          {isFull
            ? t('sponsorships.fullyCovered')
            : t('sponsorships.coveredOpen', {
                covered: item.committed_amount.toLocaleString(),
                open: remaining.toLocaleString(),
              })}
        </p>
      </div>
    </Link>
  )
}
