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
        <p className="text-6xl font-bold text-indigo-600" aria-hidden="true">
          404
        </p>
        <h1 className="mt-4 text-2xl font-bold text-gray-900">
          {t('errors.pageNotFoundTitle')}
        </h1>
        <p className="mt-2 text-gray-600">{t('errors.pageNotFoundBody')}</p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-block rounded-md bg-indigo-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-indigo-700"
          >
            {t('common.backToHome')}
          </Link>
          <Link
            href="/campaigns"
            className="inline-block rounded-md border border-indigo-600 px-6 py-2.5 text-sm font-medium text-indigo-600 hover:bg-indigo-50"
          >
            {t('campaigns.title')}
          </Link>
        </div>
      </div>
    </div>
  )
}
