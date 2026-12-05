'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useTranslation } from 'react-i18next'
import { AppLayout } from '@/components/layout/AppLayout'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/loading'
import { ElderlyCaseCard } from '@/components/sponsorship/ElderlyCaseCard'
import { SuggestCaseDialog } from '@/components/sponsorship/SuggestCaseDialog'
import { ReportAllowanceDialog } from '@/components/sponsorship/ReportAllowanceDialog'
import { useAuth } from '@/hooks/useAuth'
import { usePageTitle } from '@/hooks/usePageTitle'
import { elderlyService } from '@/services/ElderlyService'
import { registrationService } from '@/services/RegistrationService'
import { cacheKey, readListCache, writeListCache } from '@/lib/listCache'
import type {
  MyElderlyCaseRequest,
  MyRegistration,
  MySponsorship,
  PublicElderlyCaseSummary,
  ReportAllowancePaymentDto,
  SubmitElderlyCaseRequestDto,
} from '@/types'

type Tab = 'browse' | 'mine'

const PUBLIC_CASES_KEY = cacheKey('publicElderlyCases')

function CaseGridSkeleton({ label }: { label: string }) {
  return (
    <div className="mt-6" role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">{label}</span>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="flex flex-col justify-between rounded-xl border border-border bg-card p-5 shadow-sm"
          >
            <div>
              <Skeleton className="h-6 w-1/2" />
              <Skeleton className="mt-1 h-3 w-1/3" />
              <Skeleton className="mt-3 h-4 w-full" />
              <Skeleton className="mt-1 h-4 w-5/6" />
            </div>
            <div className="mt-5 space-y-2 border-t border-border pt-3">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-2 w-full" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function SponsorshipsPage() {
  const { t } = useTranslation()
  const { user } = useAuth()
  usePageTitle(t('sponsorships.heading'))
  const [tab, setTab] = useState<Tab>('browse')
  const [cases, setCases] = useState<PublicElderlyCaseSummary[]>([])
  const [mySponsorships, setMySponsorships] = useState<MySponsorship[]>([])
  const [myRequests, setMyRequests] = useState<MyElderlyCaseRequest[]>([])
  const [registrations, setRegistrations] = useState<MyRegistration[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [suggestOpen, setSuggestOpen] = useState(false)
  const [reportingFor, setReportingFor] = useState<MySponsorship | null>(null)

  // A readable list is on screen (cache or RPC) — refreshes stay silent.
  const shownRef = useRef(false)

  // Seed from the last successful fetch; runs in an effect so the first
  // client render still matches the baked HTML. The RPC always revalidates.
  useEffect(() => {
    const cached =
      readListCache<PublicElderlyCaseSummary>(PUBLIC_CASES_KEY) ?? []
    if (cached.length === 0) return
    shownRef.current = true
    setCases(cached)
    setLoading(false)
  }, [])

  const loadData = useCallback(async () => {
    if (!shownRef.current) setLoading(true)
    setError(null)
    const pubRes = await elderlyService.getPublicCases()
    if (pubRes.error) {
      // A transient failure must not blank a readable list; only surface the
      // error when there is nothing else to show.
      if (!shownRef.current) setError(pubRes.error)
    } else {
      const rows = pubRes.data ?? []
      shownRef.current = rows.length > 0
      setCases(rows)
      writeListCache(PUBLIC_CASES_KEY, rows)
    }

    if (user) {
      const [spRes, reqRes, regRes] = await Promise.all([
        elderlyService.getMySponsorships(),
        elderlyService.getMyCaseRequests(),
        registrationService.getMyRegistrations(),
      ])
      if (!spRes.error) setMySponsorships(spRes.data ?? [])
      if (!reqRes.error) setMyRequests(reqRes.data ?? [])
      if (!regRes.error) setRegistrations(regRes.data ?? [])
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

  // Enlisting an elderly case is volunteer work: the button appears only
  // for approved volunteers — the DB enforces the same rule server-side.
  const isApprovedVolunteer = registrations.some(
    r => r.kind === 'volunteer' && r.status === 'approved'
  )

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
              {t('sponsorships.heading')}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {t('sponsorships.subtitle')}
            </p>
          </div>
          {user ? (
            <div className="flex gap-2">
              <Link href="/join?type=volunteer">
                <Button variant="outline">
                  {t('sponsorships.helpInPerson')}
                </Button>
              </Link>
              {isApprovedVolunteer && (
                <Button onClick={() => setSuggestOpen(true)}>
                  {t('sponsorships.suggestCase')}
                </Button>
              )}
            </div>
          ) : (
            <div className="flex gap-2">
              <Link href="/join?type=volunteer">
                <Button variant="outline">
                  {t('sponsorships.helpInPerson')}
                </Button>
              </Link>
              <Link href="/auth/login">
                <Button>{t('sponsorships.signInToSponsorOrSuggest')}</Button>
              </Link>
            </div>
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
              {t('sponsorships.openCases', { count: cases.length })}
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
              {t('sponsorships.mySponsorships', {
                count: mySponsorships.length,
              })}
            </button>
          </div>
        )}

        {error && (
          <div className="mt-6 rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
            {error}
          </div>
        )}

        {loading ? (
          <CaseGridSkeleton label={t('common.loading')} />
        ) : tab === 'browse' ? (
          cases.length === 0 ? (
            <div className="mt-10 rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
              {t('sponsorships.noCases')}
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
                {t('sponsorships.commitmentsTitle')}
              </h2>
              {mySponsorships.length === 0 ? (
                <p className="mt-2 text-sm text-muted-foreground">
                  {t('sponsorships.noSponsorships')}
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
                            {sp.area} ·{' '}
                            {t('sponsorships.perMonth', {
                              amount: sp.monthly_amount.toLocaleString(),
                            })}
                          </p>
                        </div>
                        <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-foreground">
                          {t(`sponsorships.status.${sp.status}`)}
                        </span>
                      </div>

                      {sp.status === 'active' && (
                        <div className="mt-3 flex items-center justify-between border-t border-border pt-3 text-xs">
                          <span className="text-muted-foreground">
                            {t('sponsorships.thisMonth')}{' '}
                            <strong className="text-foreground">
                              {sp.current_month_status
                                ? t(
                                    `sponsorships.status.${sp.current_month_status}`
                                  )
                                : t('sponsorships.unpaid')}
                            </strong>
                          </span>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setReportingFor(sp)}
                          >
                            {t('sponsorships.reportPayment')}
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
                  {t('sponsorships.suggestedCases')}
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
                          ({req.area} ·{' '}
                          {t('sponsorships.perMonth', {
                            amount: req.monthly_target.toLocaleString(),
                          })}
                          )
                        </span>
                        {req.review_note && (
                          <p className="text-xs text-muted-foreground">
                            {t('sponsorships.adminNote', {
                              note: req.review_note,
                            })}
                          </p>
                        )}
                      </div>
                      <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium">
                        {t(`sponsorships.status.${req.status}`)}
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
