'use client'

import Link from 'next/link'
import type { PublicElderlyCaseSummary } from '@/types'

interface ElderlyCaseCardProps {
  item: PublicElderlyCaseSummary
}

export function ElderlyCaseCard({ item }: ElderlyCaseCardProps) {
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
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-lg font-semibold text-foreground group-hover:text-primary">
              {item.display_name}
              {item.age ? `, ${item.age}` : ''}
            </h3>
            <p className="text-xs text-muted-foreground">{item.area}</p>
          </div>
          <div className="flex shrink-0 flex-wrap justify-end gap-1.5">
            {item.is_zakat_eligible && (
              <span className="rounded-full bg-success/15 px-2.5 py-0.5 text-xs font-medium text-success">
                Zakat eligible
              </span>
            )}
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                isFull
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
              }`}
            >
              {isFull ? 'Covered' : 'Needs sponsor'}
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
            ৳{item.monthly_target.toLocaleString()}/mo
          </span>
          <span className="text-xs text-muted-foreground">
            {item.sponsor_count}{' '}
            {item.sponsor_count === 1 ? 'sponsor' : 'sponsors'}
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
            ? 'Monthly allowance fully covered'
            : `৳${item.committed_amount.toLocaleString()} covered · ৳${remaining.toLocaleString()} open`}
        </p>
      </div>
    </Link>
  )
}
