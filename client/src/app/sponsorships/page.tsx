'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { AppLayout } from '@/components/layout/AppLayout'
import { Button } from '@/components/ui/button'
import { ElderlyCaseCard } from '@/components/sponsorship/ElderlyCaseCard'
import { SuggestCaseDialog } from '@/components/sponsorship/SuggestCaseDialog'
import { ReportAllowanceDialog } from '@/components/sponsorship/ReportAllowanceDialog'
import { useAuth } from '@/hooks/useAuth'
import { elderlyService } from '@/services/ElderlyService'
import type {
  MyElderlyCaseRequest,
  MySponsorship,
  PublicElderlyCaseSummary,
  ReportAllowancePaymentDto,
  SubmitElderlyCaseRequestDto,
} from '@/types'

type Tab = 'browse' | 'mine'

export default function SponsorshipsPage() {
  const { user } = useAuth()
  const [tab, setTab] = useState<Tab>('browse')
  const [cases, setCases] = useState<PublicElderlyCaseSummary[]>([])
  const [mySponsorships, setMySponsorships] = useState<MySponsorship[]>([])
  const [myRequests, setMyRequests] = useState<MyElderlyCaseRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [suggestOpen, setSuggestOpen] = useState(false)
  const [reportingFor, setReportingFor] = useState<MySponsorship | null>(null)

  const loadData = useCallback(async () => {
    setLoading(true)
    setError(null)
    const pubRes = await elderlyService.getPublicCases()
    if (pubRes.error) setError(pubRes.error)
    else setCases(pubRes.data ?? [])

    if (user) {
      const [spRes, reqRes] = await Promise.all([
        elderlyService.getMySponsorships(),
        elderlyService.getMyCaseRequests(),
      ])
      if (!spRes.error) setMySponsorships(spRes.data ?? [])
      if (!reqRes.error) setMyRequests(reqRes.data ?? [])
    }
    setLoading(false)
  }, [user])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const handleSuggest = async (
    dto: SubmitElderlyCaseRequestDto
  ): Promise<string | null> => {
    const res = await elderlyService.submitCaseRequest(dto)
    if (res.error) return res.error
    await loadData()
    setTab('mine')
    return null
  }

  const handleReportPayment = async (
    dto: ReportAllowancePaymentDto
  ): Promise<string | null> => {
    const res = await elderlyService.reportAllowancePayment(dto)
    if (res.error) return res.error
    await loadData()
    return null
  }

  return (
    <AppLayout>
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
              Elderly Monthly Care
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Take responsibility for an elderly person&apos;s monthly
              allowance. Multiple donors can share a case, and you can sponsor
              more than one person.
            </p>
          </div>
          {user ? (
            <Button onClick={() => setSuggestOpen(true)}>Suggest a Case</Button>
          ) : (
            <Link href="/auth/login">
              <Button variant="outline">Sign in to Sponsor or Suggest</Button>
            </Link>
          )}
        </div>

        {user && (
          <div className="mt-6 flex gap-2 border-b border-border">
            <button
              type="button"
              onClick={() => setTab('browse')}
              className={`border-b-2 px-4 py-2 text-sm font-medium transition ${
                tab === 'browse'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              Open Cases ({cases.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('mine')}
              className={`border-b-2 px-4 py-2 text-sm font-medium transition ${
                tab === 'mine'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              My Sponsorships ({mySponsorships.length})
            </button>
          </div>
        )}

        {error && (
          <div className="mt-6 rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
            {error}
          </div>
        )}

        {loading ? (
          <p className="mt-10 text-center text-sm text-muted-foreground">
            Loading...
          </p>
        ) : tab === 'browse' ? (
          cases.length === 0 ? (
            <div className="mt-10 rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
              No elderly cases listed yet.
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {cases.map(item => (
                <ElderlyCaseCard key={item.id} item={item} />
              ))}
            </div>
          )
        ) : (
          <div className="mt-6 space-y-8">
            <section>
              <h2 className="text-lg font-semibold text-foreground">
                Your Monthly Commitments
              </h2>
              {mySponsorships.length === 0 ? (
                <p className="mt-2 text-sm text-muted-foreground">
                  You haven&apos;t sponsored anyone yet. Browse open cases to
                  get started.
                </p>
              ) : (
                <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
                  {mySponsorships.map(sp => (
                    <div
                      key={sp.id}
                      className="rounded-xl border border-border bg-card p-5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <Link
                            href={`/sponsorships/detail?id=${encodeURIComponent(sp.case_id)}`}
                            className="font-semibold text-foreground hover:text-primary"
                          >
                            {sp.display_name}
                          </Link>
                          <p className="text-xs text-muted-foreground">
                            {sp.area} · ৳{sp.monthly_amount.toLocaleString()}/mo
                          </p>
                        </div>
                        <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium capitalize text-foreground">
                          {sp.status}
                        </span>
                      </div>

                      {sp.status === 'active' && (
                        <div className="mt-3 flex items-center justify-between border-t border-border pt-3 text-xs">
                          <span className="text-muted-foreground">
                            This month:{' '}
                            <strong className="capitalize text-foreground">
                              {sp.current_month_status ?? 'Unpaid'}
                            </strong>
                          </span>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setReportingFor(sp)}
                          >
                            Report Payment
                          </Button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            {myRequests.length > 0 && (
              <section>
                <h2 className="text-lg font-semibold text-foreground">
                  Your Suggested Cases
                </h2>
                <div className="mt-3 space-y-2">
                  {myRequests.map(req => (
                    <div
                      key={req.id}
                      className="flex items-center justify-between rounded-lg border border-border bg-card px-4 py-3 text-sm"
                    >
                      <div>
                        <span className="font-medium text-foreground">
                          {req.display_name}
                        </span>{' '}
                        <span className="text-xs text-muted-foreground">
                          ({req.area} · ৳{req.monthly_target.toLocaleString()}
                          /mo)
                        </span>
                        {req.review_note && (
                          <p className="text-xs text-muted-foreground">
                            Admin note: {req.review_note}
                          </p>
                        )}
                      </div>
                      <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium capitalize">
                        {req.status.replace('_', ' ')}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>

      <SuggestCaseDialog
        open={suggestOpen}
        onClose={() => setSuggestOpen(false)}
        onSubmit={handleSuggest}
      />

      {reportingFor && (
        <ReportAllowanceDialog
          open={Boolean(reportingFor)}
          sponsorshipId={reportingFor.id}
          caseName={reportingFor.display_name}
          defaultAmount={reportingFor.monthly_amount}
          onClose={() => setReportingFor(null)}
          onSubmit={handleReportPayment}
        />
      )}
    </AppLayout>
  )
}
