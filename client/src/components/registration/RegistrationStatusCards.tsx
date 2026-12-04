'use client'

import Link from 'next/link'
import { useTranslation } from 'react-i18next'
import type { MyRegistration, SupporterRegistrationStatus } from '@/types'

const statusChip: Record<SupporterRegistrationStatus, string> = {
  pending: 'bg-warning/10 text-warning',
  approved: 'bg-success/15 text-success',
  rejected: 'bg-destructive/10 text-destructive',
}

/**
 * The registrant's own view of their submissions. An approved donor gets a
 * direct path into the sponsorship program — the actual money commitment
 * always happens through their own account on /sponsorships.
 */
export function RegistrationStatusCards({
  registrations,
}: {
  registrations: MyRegistration[]
}) {
  const { t } = useTranslation()
  if (registrations.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        {t('join.statusCards.empty')}
      </p>
    )
  }

  return (
    <div className="space-y-3">
      {registrations.map(reg => (
        <div
          key={reg.id}
          className="rounded-xl border border-border bg-card p-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="font-semibold text-foreground">
                {reg.kind === 'volunteer'
                  ? t('join.statusCards.kindVolunteer')
                  : t('join.statusCards.kindDonor')}
              </p>
              <p className="text-xs text-muted-foreground">
                {reg.area} · {reg.phone}
                {reg.kind === 'donor' && reg.monthly_capacity
                  ? ` · ${t('join.statusCards.capacity', {
                      amount: reg.monthly_capacity.toLocaleString(),
                    })}`
                  : ''}
                {reg.kind === 'volunteer' && reg.availability
                  ? ` · ${reg.availability}`
                  : ''}
              </p>
              {reg.review_note && (
                <p className="mt-1 text-xs text-muted-foreground">
                  {t('join.statusCards.adminNote', { note: reg.review_note })}
                </p>
              )}
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusChip[reg.status]}`}
              >
                {t(`status.${reg.status}`)}
              </span>
              {reg.kind === 'donor' && reg.status === 'approved' && (
                <Link href="/sponsorships">
                  <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                    {t('join.statusCards.startSponsoring')}
                  </span>
                </Link>
              )}
            </div>
          </div>
          {reg.kind === 'volunteer' && reg.status === 'approved' && (
            <p className="mt-2 border-t border-border pt-2 text-xs text-muted-foreground">
              {t('join.statusCards.volunteerApproved')}
            </p>
          )}
        </div>
      ))}
    </div>
  )
}
