'use client'

import Link from 'next/link'
import { useTranslation } from 'react-i18next'

/**
 * Shared "page not found" view. Rendered by the RouteAccessGuard for
 * unknown routes ('notFound' access level) and by app/not-found.tsx for
 * the statically exported 404.html.
 */
export function NotFoundView() {
  const { t } = useTranslation()
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="py-12 text-center">
        <p className="text-6xl font-bold text-primary" aria-hidden="true">
          404
        </p>
        <h1 className="mt-4 text-2xl font-bold text-foreground">
          {t('errors.pageNotFoundTitle')}
        </h1>
        <p className="mt-2 text-muted-foreground">
          {t('errors.pageNotFoundBody')}
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-block rounded-md bg-primary px-6 py-2.5 text-sm font-medium text-white hover:bg-primary/90"
          >
            {t('common.backToHome')}
          </Link>
          <Link
            href="/campaigns"
            className="inline-block rounded-md border border-primary px-6 py-2.5 text-sm font-medium text-primary hover:bg-primary/10"
          >
            {t('campaigns.title')}
          </Link>
        </div>
      </div>
    </div>
  )
}
