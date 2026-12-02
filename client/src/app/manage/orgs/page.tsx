'use client'

import { AppLayout } from '@/components/layout/AppLayout'
import { useRequireAuth } from '@/hooks/useAuth'
import { useOrganization } from '@/hooks/useOrganization'
import { useRequiredParam } from '@/hooks/useQueryParam'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useTranslation } from 'react-i18next'

export default function ManageOrgsPage() {
  useRequireAuth()
  const { t } = useTranslation()
  usePageTitle(t('titles.organizations'))
  const orgId = useRequiredParam('id')
  const router = useRouter()
  const { selectOrgById } = useOrganization()

  // Handle initial selection from ?id= (e.g., invite links, org cards). A
  // successful selection takes the user INTO the org workspace; suspended
  // or unknown orgs stay here with the selector/suspension state visible.
  useEffect(() => {
    if (!orgId) return
    let cancelled = false
    selectOrgById(orgId).then(success => {
      if (cancelled) return
      if (success) {
        router.replace('/dashboard')
      } else {
        // Clean the ?id so a reload doesn't retry a dead selection
        window.history.replaceState({}, '', '/manage/orgs')
      }
    })
    return () => {
      cancelled = true
    }
  }, [orgId, selectOrgById, router])

  // Render the org list (provider handles blocking when multiple orgs & none selected)
  return (
    <AppLayout>
      <div className="space-y-6">
        <OrgList />
      </div>
    </AppLayout>
  )
}

function OrgList() {
  const { t } = useTranslation()
  const { organizations, loading } = useOrganization()

  if (loading) return <div>{t('common.loading')}</div>

  return (
    <>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t('orgs.title')}</h1>
        <Link
          href="/org/request"
          className="rounded-md bg-primary px-4 py-2 text-white hover:bg-primary/90"
        >
          {t('orgs.request')}
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {organizations.map(org => (
          <div
            key={org.id}
            className={`rounded-lg bg-card p-6 shadow ${
              org.status === 'active'
                ? 'transition-shadow hover:shadow-md'
                : 'bg-muted opacity-75'
            }`}
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                {org.status === 'active' ? (
                  <Link href={`/manage/orgs?id=${org.id}`} className="block">
                    <h2 className="text-lg font-semibold text-foreground hover:text-primary">
                      {org.name}
                    </h2>
                  </Link>
                ) : (
                  <h2 className="text-lg font-semibold text-muted-foreground">
                    {org.name}
                  </h2>
                )}
                <p className="mt-1 text-sm text-muted-foreground">
                  {org.description ?? t('org.noDescription')}
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  {t('orgs.yourRole', {
                    role: t(`roles.${org.user_role}`, {
                      defaultValue: org.user_role,
                    }),
                  })}
                </p>
              </div>
              {org.status === 'suspended' && (
                <span className="ml-4 shrink-0 rounded-full bg-destructive/10 px-3 py-1 text-xs font-medium text-destructive">
                  {t('status.suspended')}
                </span>
              )}
            </div>
          </div>
        ))}
        {organizations.length === 0 && (
          <div className="col-span-full py-8 text-center">
            <p className="mb-4 text-muted-foreground">{t('orgs.empty')}</p>
            <Link
              href="/org/request"
              className="inline-block rounded-md bg-primary px-4 py-2 text-white hover:bg-primary/90"
            >
              {t('orgs.request')}
            </Link>
          </div>
        )}
      </div>
    </>
  )
}
