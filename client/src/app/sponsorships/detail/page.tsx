'use client'

import { Suspense, useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useTranslation } from 'react-i18next'
import { AppLayout } from '@/components/layout/AppLayout'
import { Button } from '@/components/ui/button'
import { CommitSponsorshipDialog } from '@/components/sponsorship/CommitSponsorshipDialog'
import { ReportAllowanceDialog } from '@/components/sponsorship/ReportAllowanceDialog'
import { useAuth } from '@/hooks/useAuth'
import { elderlyService } from '@/services/ElderlyService'
import type {
  AllowancePayment,
  PublicElderlyCaseDetail,
  ReportAllowancePaymentDto,
} from '@/types'

function SponsorshipDetailContent() {
  const { t } = useTranslation()
  const params = useSearchParams()
  const caseId = params.get('id')
  const { user } = useAuth()

  const [detail, setDetail] = useState<PublicElderlyCaseDetail | null>(null)
  const [payments, setPayments] = useState<AllowancePayment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [commitOpen, setCommitOpen] = useState(false)
  const [reportOpen, setReportOpen] = useState(false)

  const load = useCallback(async () => {
    if (!caseId) {
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    const res = await elderlyService.getPublicCase(caseId)
    if (res.error) {
      setError(res.error)
      setLoading(false)
      return
    }
    setDetail(res.data)
    if (res.data?.my_sponsorship_id) {
      const pRes = await elderlyService.getMyAllowancePayments(
        res.data.my_sponsorship_id
      )
      if (!pRes.error) setPayments(pRes.data ?? [])
    }
    setLoading(false)
  }, [caseId])

  useEffect(() => {
    void load()
  }, [load])

  const handleCommit = async (
    amount: number,
    note?: string
  ): Promise<string | null> => {
    if (!detail) return 'Case not found'
    const res = await elderlyService.commitSponsorship(detail.id, amount, note)
    if (res.error) return res.error
    await load()
    return null
  }

  const handleReportPayment = async (
    dto: ReportAllowancePaymentDto
  ): Promise<string | null> => {
    const res = await elderlyService.reportAllowancePayment(dto)
    if (res.error) return res.error
    await load()
    return null
  }

  if (!caseId) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center text-sm text-muted-foreground">
        {t('sponsorships.missingCaseId')}{' '}
        <Link href="/sponsorships" className="text-primary underline">
          {t('sponsorships.backToCases')}
        </Link>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center text-sm text-muted-foreground">
        {t('common.loading')}
      </div>
    )
  }

  if (error || !detail) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center text-sm text-destructive">
        {error ?? t('sponsorships.caseNotFound')}
      </div>
    )
  }

  const remaining = Math.max(0, detail.monthly_target - detail.committed_amount)
  const pct = Math.min(
    100,
    Math.round(
      (detail.committed_amount / Math.max(1, detail.monthly_target)) * 100
    )
  )

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6">
      <Link
        href="/sponsorships"
        className="text-xs font-medium text-muted-foreground hover:text-foreground"
      >
        {t('sponsorships.backToCare')}
      </Link>

      <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-foreground">
              {detail.display_name}
              {detail.age ? `, ${detail.age}` : ''}
            </h1>
            <p className="text-sm text-muted-foreground">{detail.area}</p>
          </div>
          <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium">
            {t(`sponsorships.status.${detail.status}`)}
          </span>
        </div>

        <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-foreground">
          {detail.story}
        </p>

        <div className="mt-6 space-y-2 rounded-lg bg-muted/50 p-4">
          <div className="flex items-baseline justify-between">
            <span className="text-lg font-semibold text-foreground">
              {t('sponsorships.perMonthLong', {
                amount: detail.monthly_target.toLocaleString(),
              })}
            </span>
            <span className="text-xs text-muted-foreground">
              {t('sponsorships.sponsorCount', { count: detail.sponsor_count })}
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: `${pct}%` }}
            />
          </div>
          <p className="text-xs text-muted-foreground">
            {t('sponsorships.coveredOpen', {
              covered: detail.committed_amount.toLocaleString(),
              open: remaining.toLocaleString(),
            })}
          </p>

          <div className="pt-2">
            {detail.my_sponsorship_id ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/30 bg-primary/5 px-3 py-2 text-xs">
                <span>
                  {t('sponsorships.youSponsor')}{' '}
                  <strong>
                    {t('sponsorships.perMonth', {
                      amount: (detail.my_monthly_amount ?? 0).toLocaleString(),
                    })}
                  </strong>
                  {detail.my_sponsorship_status
                    ? ' ' +
                      t('sponsorships.youSponsorStatus', {
                        status: t(
                          `sponsorships.status.${detail.my_sponsorship_status}`
                        ),
                      })
                    : ''}
                </span>
                {detail.my_sponsorship_status === 'active' && (
                  <Button size="sm" onClick={() => setReportOpen(true)}>
                    {t('sponsorships.reportMonthlyPayment')}
                  </Button>
                )}
              </div>
            ) : remaining > 0 && detail.status === 'active' ? (
              user ? (
                <Button onClick={() => setCommitOpen(true)}>
                  {t('sponsorships.takeResponsibility')}
                </Button>
              ) : (
                <Link href="/auth/login">
                  <Button>{t('sponsorships.signInToSponsor')}</Button>
                </Link>
              )
            ) : null}
          </div>
        </div>
      </div>

      {detail.can_view_private && (
        <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
          <h2 className="text-base font-semibold text-foreground">
            {t('sponsorships.privateTitle')}
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {t('sponsorships.privateSubtitle')}
          </p>
          <dl className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
            {detail.full_name && (
              <div>
                <dt className="text-xs text-muted-foreground">
                  {t('sponsorships.fullName')}
                </dt>
                <dd className="font-medium">{detail.full_name}</dd>
              </div>
            )}
            {detail.phone && (
              <div>
                <dt className="text-xs text-muted-foreground">
                  {t('sponsorships.phone')}
                </dt>
                <dd className="font-medium">{detail.phone}</dd>
              </div>
            )}
            {detail.full_address && (
              <div className="sm:col-span-2">
                <dt className="text-xs text-muted-foreground">
                  {t('sponsorships.address')}
                </dt>
                <dd className="font-medium">{detail.full_address}</dd>
              </div>
            )}
            {detail.payment_details?.bkash && (
              <div>
                <dt className="text-xs text-muted-foreground">bKash</dt>
                <dd className="font-medium">{detail.payment_details.bkash}</dd>
              </div>
            )}
            {detail.payment_details?.nagad && (
              <div>
                <dt className="text-xs text-muted-foreground">Nagad</dt>
                <dd className="font-medium">{detail.payment_details.nagad}</dd>
              </div>
            )}
            {detail.payment_details?.instructions && (
              <div className="sm:col-span-2">
                <dt className="text-xs text-muted-foreground">
                  {t('sponsorships.instructions')}
                </dt>
                <dd className="font-medium">
                  {detail.payment_details.instructions}
                </dd>
              </div>
            )}
          </dl>
        </div>
      )}

      {payments.length > 0 && (
        <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
          <h2 className="text-base font-semibold text-foreground">
            {t('sponsorships.paymentHistory')}
          </h2>
          <div className="mt-3 space-y-2">
            {payments.map(p => (
              <div
                key={p.id}
                className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-sm"
              >
                <div>
                  <span className="font-medium">
                    {p.billing_month.slice(0, 7)}
                  </span>{' '}
                  · ৳{p.amount.toLocaleString()} ({p.method})
                  {p.reference && (
                    <span className="ml-2 text-xs text-muted-foreground">
                      {t('sponsorships.ref', { reference: p.reference })}
                    </span>
                  )}
                </div>
                <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium">
                  {t(`sponsorships.status.${p.status}`)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <CommitSponsorshipDialog
        open={commitOpen}
        caseName={detail.display_name}
        remaining={remaining}
        onClose={() => setCommitOpen(false)}
        onSubmit={handleCommit}
      />

      {detail.my_sponsorship_id && (
        <ReportAllowanceDialog
          open={reportOpen}
          sponsorshipId={detail.my_sponsorship_id}
          caseName={detail.display_name}
          defaultAmount={detail.my_monthly_amount ?? remaining}
          onClose={() => setReportOpen(false)}
          onSubmit={handleReportPayment}
        />
      )}
    </div>
  )
}

export default function SponsorshipDetailPage() {
  const { t } = useTranslation()
  return (
    <AppLayout>
      <Suspense
        fallback={
          <div className="py-12 text-center text-sm text-muted-foreground">
            {t('common.loading')}
          </div>
        }
      >
        <SponsorshipDetailContent />
      </Suspense>
    </AppLayout>
  )
}
