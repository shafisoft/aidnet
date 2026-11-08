'use client'

import { useTranslation } from 'react-i18next'
import type { OrganizationView } from '@/types'

/**
 * Modal shown when the user belongs to multiple orgs (or a forced selection is
 * required) and must pick one. Presentational only — selection is delegated to
 * `onSelect`, which performs the real org fetch + storage write.
 */
export function OrganizationSelector({
  organizations,
  onSelect,
  message,
}: {
  organizations: OrganizationView[]
  onSelect: (orgId: string) => void
  message?: string | null
}) {
  const { t } = useTranslation()

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted p-4">
      <div className="w-full max-w-2xl space-y-6 rounded-lg bg-card p-8 shadow">
        <h1 className="text-center text-2xl font-bold">
          {t('selector.title')}
        </h1>
        {message && (
          <div className="rounded-md bg-warning/10 p-4 text-sm text-warning">
            {message}
          </div>
        )}
        <p className="text-center text-muted-foreground">
          {t('selector.subtitle')}
        </p>
        <div className="grid gap-4 md:grid-cols-2">
          {organizations.map(org => {
            const isSuspended = org.status === 'suspended'
            return (
              <button
                key={org.id}
                onClick={() => onSelect(org.id)}
                disabled={isSuspended}
                className={`rounded-lg border p-6 text-left transition-colors ${
                  isSuspended
                    ? 'cursor-not-allowed border-border bg-muted opacity-60'
                    : 'hover:border-primary/60 hover:bg-primary/10'
                }`}
              >
                <h2 className="text-lg font-semibold">
                  {org.name}{' '}
                  {org.kind === 'personal' && (
                    <span className="ml-1 rounded bg-primary/10 px-1.5 py-0.5 align-middle text-xs font-medium text-primary">
                      {t('selector.personalBadge')}
                    </span>
                  )}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {org.description ?? t('org.noDescription')}
                </p>
                {isSuspended && (
                  <p className="mt-1 text-xs font-medium text-destructive">
                    {t('status.suspended')}
                  </p>
                )}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
