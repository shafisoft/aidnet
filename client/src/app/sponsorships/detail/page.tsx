'use client'

import { Suspense, useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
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
        Missing case ID.{' '}
        <Link href="/sponsorships" className="text-primary underline">
          Back to cases
        </Link>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center text-sm text-muted-foreground">
        Loading...
      </div>
    )
  }

  if (error || !detail) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center text-sm text-destructive">
        {error ?? 'Case not found.'}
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
        ← Back to Elderly Care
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
          <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium capitalize">
            {detail.status.replace('_', ' ')}
          </span>
        </div>

        <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-foreground">
          {detail.story}
        </p>

        <div className="mt-6 space-y-2 rounded-lg bg-muted/50 p-4">
          <div className="flex items-baseline justify-between">
            <span className="text-lg font-semibold text-foreground">
              ৳{detail.monthly_target.toLocaleString()}/month
            </span>
            <span className="text-xs text-muted-foreground">
              {detail.sponsor_count}{' '}
              {detail.sponsor_count === 1 ? 'sponsor' : 'sponsors'}
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: `${pct}%` }}
            />
          </div>
          <p className="text-xs text-muted-foreground">
            ৳{detail.committed_amount.toLocaleString()} covered · ৳
            {remaining.toLocaleString()} open
          </p>

          <div className="pt-2">
            {detail.my_sponsorship_id ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/30 bg-primary/5 px-3 py-2 text-xs">
                <span>
                  You sponsor{' '}
                  <strong>
                    ৳{(detail.my_monthly_amount ?? 0).toLocaleString()}/mo
                  </strong>{' '}
                  ({detail.my_sponsorship_status})
                </span>
                {detail.my_sponsorship_status === 'active' && (
                  <Button size="sm" onClick={() => setReportOpen(true)}>
                    Report Monthly Payment
                  </Button>
                )}
              </div>
            ) : remaining > 0 && detail.status === 'active' ? (
              user ? (
                <Button onClick={() => setCommitOpen(true)}>
                  Take Monthly Responsibility
                </Button>
              ) : (
                <Link href="/auth/login">
                  <Button>Sign in to Sponsor</Button>
                </Link>
              )
            ) : null}
          </div>
        </div>
      </div>

      {detail.can_view_private && (
        <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
          <h2 className="text-base font-semibold text-foreground">
            Private Contact &amp; Payment Details
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Visible only to active sponsors and system admins.
          </p>
          <dl className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
            {detail.full_name && (
              <div>
                <dt className="text-xs text-muted-foreground">Full Name</dt>
                <dd className="font-medium">{detail.full_name}</dd>
              </div>
            )}
            {detail.phone && (
              <div>
                <dt className="text-xs text-muted-foreground">Phone</dt>
                <dd className="font-medium">{detail.phone}</dd>
              </div>
            )}
            {detail.full_address && (
              <div className="sm:col-span-2">
                <dt className="text-xs text-muted-foreground">Address</dt>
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
                <dt className="text-xs text-muted-foreground">Instructions</dt>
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
            Your Monthly Payment History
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
                      Ref: {p.reference}
                    </span>
                  )}
                </div>
                <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium capitalize">
                  {p.status}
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
  return (
    <AppLayout>
      <Suspense
        fallback={
          <div className="py-12 text-center text-sm text-muted-foreground">
            Loading...
          </div>
        }
      >
        <SponsorshipDetailContent />
      </Suspense>
    </AppLayout>
  )
}
