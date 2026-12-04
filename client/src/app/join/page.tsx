'use client'

import { Suspense, useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useTranslation } from 'react-i18next'
import { AppLayout } from '@/components/layout/AppLayout'
import { SupporterRegistrationForm } from '@/components/registration/SupporterRegistrationForm'
import { RegistrationStatusCards } from '@/components/registration/RegistrationStatusCards'
import { AssignmentCard } from '@/components/registration/AssignmentCard'
import { AssignmentReportDialog } from '@/components/registration/AssignmentReportDialog'
import { useAuth } from '@/hooks/useAuth'
import { registrationService } from '@/services/RegistrationService'
import type {
  MyAssignment,
  MyRegistration,
  SubmitAssignmentReportDto,
  SubmitSupporterRegistrationDto,
} from '@/types'

type Tab = 'volunteer' | 'donor' | 'activity'

function JoinContent() {
  const { t } = useTranslation()
  const params = useSearchParams()
  const { user } = useAuth()
  const [tab, setTab] = useState<Tab>(
    params.get('type') === 'donor' ? 'donor' : 'volunteer'
  )
  const [registrations, setRegistrations] = useState<MyRegistration[]>([])
  const [assignments, setAssignments] = useState<MyAssignment[]>([])
  const [loading, setLoading] = useState(true)
  const [reportingFor, setReportingFor] = useState<MyAssignment | null>(null)

  const loadMine = useCallback(async () => {
    if (!user) {
      setLoading(false)
      return
    }
    setLoading(true)
    const [regRes, asgRes] = await Promise.all([
      registrationService.getMyRegistrations(),
      registrationService.getMyAssignments(),
    ])
    if (!regRes.error) setRegistrations(regRes.data ?? [])
    if (!asgRes.error) setAssignments(asgRes.data ?? [])
    setLoading(false)
  }, [user])

  useEffect(() => {
    void loadMine()
  }, [loadMine])

  const handleRegister = async (
    dto: SubmitSupporterRegistrationDto
  ): Promise<{ id: string | null; error: string | null }> => {
    const res = await registrationService.submitRegistration(dto)
    if (res.error) return { id: null, error: res.error }
    if (user) await loadMine()
    return { id: res.data ?? null, error: null }
  }

  const handleReport = async (
    dto: SubmitAssignmentReportDto
  ): Promise<string | null> => {
    const res = await registrationService.submitAssignmentReport(dto)
    if (res.error) return res.error
    await loadMine()
    return null
  }

  const handleQuickConfirm = async (
    assignment: MyAssignment,
    recommendation: 'received' | 'not_received'
  ) => {
    const findings =
      recommendation === 'received'
        ? t('join.deliveredNote')
        : (window.prompt(t('join.whatWentWrong')) ?? '')
    if (recommendation === 'not_received' && !findings.trim()) return
    const res = await registrationService.submitAssignmentReport({
      assignment_id: assignment.id,
      findings: findings.trim(),
      recommendation,
    })
    if (res.error) {
      window.alert(res.error)
      return
    }
    await loadMine()
  }

  const openAssignments = assignments.filter(
    a => a.status === 'assigned' || a.status === 'submitted'
  )

  return (
    <AppLayout>
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground sm:text-3xl">
            {t('join.title')}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t('join.subtitle')}
          </p>
        </div>

        <div className="mt-6 flex gap-2 border-b border-border">
          <button
            type="button"
            onClick={() => setTab('volunteer')}
            className={`border-b-2 px-4 py-2 text-sm font-medium transition ${
              tab === 'volunteer'
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            {t('join.tabVolunteer')}
          </button>
          <button
            type="button"
            onClick={() => setTab('donor')}
            className={`border-b-2 px-4 py-2 text-sm font-medium transition ${
              tab === 'donor'
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            {t('join.tabDonor')}
          </button>
          {user && (
            <button
              type="button"
              onClick={() => setTab('activity')}
              className={`border-b-2 px-4 py-2 text-sm font-medium transition ${
                tab === 'activity'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              {t('join.tabActivity', { count: openAssignments.length })}
            </button>
          )}
        </div>

        {tab === 'volunteer' ? (
          <div className="mt-6 rounded-xl border border-border bg-card p-6">
            <h2 className="text-lg font-semibold text-foreground">
              {t('join.volunteerTitle')}
            </h2>
            <p className="mb-4 mt-1 text-sm text-muted-foreground">
              {t('join.volunteerSubtitle')}
            </p>
            <SupporterRegistrationForm
              key="volunteer"
              kind="volunteer"
              onSubmit={handleRegister}
            />
          </div>
        ) : tab === 'donor' ? (
          <div className="mt-6 rounded-xl border border-border bg-card p-6">
            <h2 className="text-lg font-semibold text-foreground">
              {t('join.donorTitle')}
            </h2>
            <p className="mb-4 mt-1 text-sm text-muted-foreground">
              {t('join.donorSubtitle')}
            </p>
            <SupporterRegistrationForm
              key="donor"
              kind="donor"
              onSubmit={handleRegister}
            />
          </div>
        ) : loading ? (
          <p className="mt-10 text-center text-sm text-muted-foreground">
            {t('common.loading')}
          </p>
        ) : (
          <div className="mt-6 space-y-8">
            <section>
              <h2 className="text-lg font-semibold text-foreground">
                {t('join.assignmentsTitle')}
              </h2>
              {assignments.length === 0 ? (
                <p className="mt-2 text-sm text-muted-foreground">
                  {t('join.noAssignments')}
                </p>
              ) : (
                <div className="mt-3 space-y-4">
                  {assignments.map(a => (
                    <AssignmentCard
                      key={a.id}
                      assignment={a}
                      onReport={setReportingFor}
                      onQuickConfirm={handleQuickConfirm}
                    />
                  ))}
                </div>
              )}
            </section>

            <section>
              <h2 className="text-lg font-semibold text-foreground">
                {t('join.registrationsTitle')}
              </h2>
              <div className="mt-3">
                <RegistrationStatusCards registrations={registrations} />
              </div>
            </section>

            <section className="rounded-xl border border-border bg-card p-5 text-sm text-muted-foreground">
              {t('join.wantToGive')}{' '}
              <Link href="/campaigns" className="text-primary hover:underline">
                {t('join.browseCampaigns')}
              </Link>{' '}
              {t('join.or')}{' '}
              <Link
                href="/sponsorships"
                className="text-primary hover:underline"
              >
                {t('join.sponsorElderly')}
              </Link>
              .
            </section>
          </div>
        )}
      </div>

      {reportingFor && (
        <AssignmentReportDialog
          open={Boolean(reportingFor)}
          assignment={reportingFor}
          onClose={() => setReportingFor(null)}
          onSubmit={handleReport}
        />
      )}
    </AppLayout>
  )
}

export default function JoinPage() {
  // useSearchParams requires a Suspense boundary in the static export.
  return (
    <Suspense fallback={null}>
      <JoinContent />
    </Suspense>
  )
}
