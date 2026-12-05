'use client'

import { useTranslation } from 'react-i18next'
import Link from 'next/link'

/**
 * Personal home for users with no organization at all — user-centric:
 * Donate, Volunteer, or Fundraise. Organizations enter only through the
 * fundraising wizard (/dashboard/campaigns/new), nowhere else. Users with
 * organizations but no selection see the OrgGate selector instead.
 */
export function PersonalHub() {
  const { t } = useTranslation()
  const cardClass =
    'block w-full rounded-lg border border-border bg-card p-4 text-left hover:border-primary'

  return (
    <div className="rounded-lg border bg-card p-8 shadow-sm">
      <h1 className="text-xl font-semibold">{t('dashboard.userHubTitle')}</h1>
      <p className="mt-2 text-muted-foreground">{t('dashboard.userHubBody')}</p>
      <div className="mt-6 space-y-3">
        <Link href="/campaigns" className={cardClass}>
          <p className="font-medium text-foreground">
            {t('dashboard.actionDonate')}
          </p>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {t('dashboard.helpDonate')}
          </p>
        </Link>
        <Link href="/join?type=volunteer" className={cardClass}>
          <p className="font-medium text-foreground">
            {t('dashboard.actionVolunteer')}
          </p>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {t('dashboard.helpVolunteer')}
          </p>
        </Link>
        <Link href="/dashboard/campaigns/new" className={cardClass}>
          <p className="font-medium text-foreground">
            {t('dashboard.actionFundraise')}
          </p>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {t('dashboard.helpFundraise')}
          </p>
        </Link>
      </div>
    </div>
  )
}
