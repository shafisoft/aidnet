'use client'

import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ConsoleShell } from '@/components/layout/ConsoleShell'
import { Button } from '@/components/ui/button'
import { useSystemAdmin } from '@/hooks/useSystemAdmin'
import { assignmentTargetLabel } from '@/lib/assignmentContext'
import { systemRegistrationService } from '@/services/SystemRegistrationService'
import { systemElderlyService } from '@/services/SystemElderlyService'
import { systemAdminCampaignService } from '@/services/SystemAdminCampaignService'
import { publicCampaignService } from '@/services/PublicCampaignService'
import type {
  AssignmentKind,
  PublicCampaignSummary,
  SupporterKind,
  SystemAllowancePayment,
  SystemAssignment,
  SystemRegistration,
} from '@/types'

type AdminTab = SupporterKind | 'assignments'
type TargetOption = { id: string; label: string }

const ASSIGNMENT_KINDS: AssignmentKind[] = [
  'verify_elderly_case',
  'verify_campaign',
  'support_campaign',
  'confirm_allowance_delivery',
]

const statusChip: Record<string, string> = {
  pending: 'bg-warning/10 text-warning',
  approved: 'bg-success/15 text-success',
  rejected: 'bg-destructive/10 text-destructive',
  assigned: 'bg-primary/10 text-primary',
  submitted: 'bg-warning/10 text-warning',
  completed: 'bg-success/15 text-success',
  dismissed: 'bg-muted text-muted-foreground',
}

export default function AdminRegistrationsPage() {
  const { t } = useTranslation()
  const { isSystemAdmin, loading: adminLoading } = useSystemAdmin()
  const [tab, setTab] = useState<AdminTab>('volunteer')
  const [registrations, setRegistrations] = useState<SystemRegistration[]>([])
  const [assignments, setAssignments] = useState<SystemAssignment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [search, setSearch] = useState('')

  // Assign-work panel state (one panel at a time, keyed by registration id)
  const [assignFor, setAssignFor] = useState<SystemRegistration | null>(null)
  const [assignKind, setAssignKind] = useState<AssignmentKind>(
    'verify_elderly_case'
  )
  const [assignTargetId, setAssignTargetId] = useState('')
  const [assignNote, setAssignNote] = useState('')
  const [targetOptions, setTargetOptions] = useState<TargetOption[]>([])
  const [targetsLoading, setTargetsLoading] = useState(false)

  const load = useCallback(async () => {
    if (!isSystemAdmin) return
    setLoading(true)
    setError(null)
    const [rRes, aRes] = await Promise.all([
      systemRegistrationService.listRegistrations(),
      systemRegistrationService.listAssignments(),
    ])
    if (rRes.error) setError(rRes.error)
    else setRegistrations(rRes.data ?? [])
    if (!aRes.error) setAssignments(aRes.data ?? [])
    setLoading(false)
  }, [isSystemAdmin])

  useEffect(() => {
    if (!adminLoading && isSystemAdmin) void load()
  }, [adminLoading, isSystemAdmin, load])

  const loadTargetOptions = useCallback(async (kind: AssignmentKind) => {
    setTargetsLoading(true)
    setAssignTargetId('')
    const asOption = (id: string, label: string): TargetOption => ({
      id,
      label,
    })
    let options: TargetOption[] = []
    if (kind === 'verify_elderly_case') {
      const res = await systemElderlyService.listCases('pending_review')
      options = (res.data ?? []).map(c =>
        asOption(c.id, `${c.display_name} (${c.area})`)
      )
    } else if (kind === 'verify_campaign') {
      const res = await systemAdminCampaignService.getPendingCampaigns()
      options = (res.data ?? []).map(c => asOption(c.id, c.title))
    } else if (kind === 'support_campaign') {
      const res = await publicCampaignService.getPublicCampaigns()
      options = (res.data ?? [])
        .filter((c): c is PublicCampaignSummary => Boolean(c))
        .map(c => asOption(c.id, `${c.title} (${c.org_name})`))
    } else {
      const res = await systemElderlyService.listPayments('pending')
      options = (res.data ?? []).map((p: SystemAllowancePayment) =>
        asOption(
          p.id,
          `${p.case_display_name} — ${p.billing_month.slice(0, 7)} · ৳${p.amount.toLocaleString()}`
        )
      )
    }
    setTargetOptions(options)
    setTargetsLoading(false)
  }, [])

  const handlePickKind = (kind: AssignmentKind) => {
    setAssignKind(kind)
    void loadTargetOptions(kind)
  }

  const handleReview = async (reg: SystemRegistration, approve: boolean) => {
    let note: string | undefined
    if (!approve) {
      note =
        window.prompt(
          reg.status === 'pending'
            ? t('admin.registrations.rejectionReason')
            : t('admin.registrations.deactivateReason')
        ) ?? ''
      if (!note.trim()) return
    }
    const res = await systemRegistrationService.reviewRegistration(
      reg.id,
      approve,
      note
    )
    if (res.error) setError(res.error)
    else await load()
  }

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!assignFor || !assignTargetId) return
    const res = await systemRegistrationService.createAssignment({
      registration_id: assignFor.id,
      kind: assignKind,
      target_id: assignTargetId,
      note: assignNote.trim() || null,
    })
    if (res.error) {
      setError(res.error)
      return
    }
    setAssignFor(null)
    setAssignNote('')
    await load()
  }

  const handleAssignmentUpdate = async (
    assignmentId: string,
    decision: 'complete' | 'dismiss'
  ) => {
    let note: string | undefined
    if (decision === 'dismiss') {
      note = window.prompt(t('admin.registrations.dismissalReason')) ?? ''
      if (!note.trim()) return
    }
    const res = await systemRegistrationService.updateAssignment(
      assignmentId,
      decision,
      note
    )
    if (res.error) setError(res.error)
    else await load()
  }

  const kindRegistrations = registrations.filter(r => r.kind === tab)
  const filtered = kindRegistrations.filter(r => {
    if (statusFilter !== 'all' && r.status !== statusFilter) return false
    if (!search.trim()) return true
    const q = search.toLowerCase()
    return (
      r.full_name.toLowerCase().includes(q) ||
      r.phone.includes(q) ||
      r.area.toLowerCase().includes(q)
    )
  })

  return (
    <ConsoleShell variant="admin">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            {t('admin.registrations.title')}
          </h1>
          <p className="text-sm text-muted-foreground">
            {t('admin.registrations.subtitle')}
          </p>
        </div>

        {error && (
          <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </div>
        )}

        <div className="flex flex-wrap gap-2 border-b border-border">
          {(
            [
              { key: 'volunteer', labelKey: 'tabVolunteers' },
              { key: 'donor', labelKey: 'tabDonors' },
              { key: 'assignments', labelKey: 'tabAssignments' },
            ] as { key: AdminTab; labelKey: string }[]
          ).map(({ key, labelKey }) => {
            const count =
              key === 'assignments'
                ? assignments.filter(a => a.status !== 'completed').length
                : registrations.filter(r => r.kind === key).length
            return (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`border-b-2 px-4 py-2 text-sm font-medium ${
                  tab === key
                    ? 'border-primary text-primary'
                    : 'border-transparent text-muted-foreground'
                }`}
              >
                {t(`admin.registrations.${labelKey}`)} ({count})
              </button>
            )
          })}
        </div>

        {loading ? (
          <p className="text-sm text-muted-foreground">{t('common.loading')}</p>
        ) : tab === 'assignments' ? (
          assignments.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {t('admin.registrations.noAssignments')}
            </p>
          ) : (
            <div className="space-y-3">
              {assignments.map(a => (
                <div
                  key={a.id}
                  className="rounded-xl border border-border bg-card p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-foreground">
                        {t(`join.kind.${a.kind}`)} — {assignmentTargetLabel(a)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {a.volunteer_name} · {a.volunteer_phone ?? '—'} ·{' '}
                        {a.volunteer_area ?? '—'} ·{' '}
                        {t('admin.registrations.targetStatus')}{' '}
                        <span>
                          {a.target_status
                            ? t(`status.${a.target_status}`)
                            : '—'}
                        </span>
                      </p>
                      {a.note && (
                        <p className="mt-1 text-xs text-muted-foreground">
                          {t('admin.registrations.note', { note: a.note })}
                        </p>
                      )}
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusChip[a.status] ?? 'bg-muted text-muted-foreground'}`}
                    >
                      {t(`status.${a.status}`)}
                    </span>
                  </div>

                  {a.report_findings && (
                    <div className="mt-3 rounded-lg bg-muted/50 p-3 text-xs">
                      <p className="text-foreground">{a.report_findings}</p>
                      <p className="mt-1 text-muted-foreground">
                        {a.report_recommendation && (
                          <>
                            {t('join.assignment.recommendation')}{' '}
                            <strong className="text-foreground">
                              {t(
                                `join.recommendation.${a.report_recommendation}`
                              )}
                            </strong>
                            {' · '}
                          </>
                        )}
                        {a.report_photo_urls && (
                          <a
                            href={a.report_photo_urls}
                            target="_blank"
                            rel="noreferrer"
                            className="text-primary hover:underline"
                          >
                            {t('join.assignment.photos')}
                          </a>
                        )}
                      </p>
                    </div>
                  )}

                  {(a.status === 'assigned' || a.status === 'submitted') && (
                    <div className="mt-3 flex gap-2 border-t border-border pt-3">
                      <Button
                        size="sm"
                        onClick={() => handleAssignmentUpdate(a.id, 'complete')}
                      >
                        {t('admin.registrations.markCompleted')}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleAssignmentUpdate(a.id, 'dismiss')}
                      >
                        {t('admin.registrations.dismiss')}
                      </Button>
                    </div>
                  )}
                  {a.completion_note && (
                    <p className="mt-2 text-xs text-muted-foreground">
                      {t('admin.registrations.closedNote', {
                        note: a.completion_note,
                      })}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-3">
              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                className="rounded-lg border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="all">
                  {t('admin.registrations.allStatuses')}
                </option>
                <option value="pending">{t('status.pending')}</option>
                <option value="approved">{t('status.approved')}</option>
                <option value="rejected">{t('status.rejected')}</option>
              </select>
              <input
                type="search"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder={t('admin.registrations.searchPlaceholder')}
                className="rounded-lg border border-input bg-background px-3 py-2 text-sm"
              />
            </div>

            {filtered.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {t('admin.registrations.noMatch', {
                  kind:
                    tab === 'volunteer'
                      ? t('admin.registrations.tabVolunteers')
                      : t('admin.registrations.tabDonors'),
                })}
              </p>
            ) : (
              <div className="space-y-3">
                {filtered.map(reg => (
                  <div
                    key={reg.id}
                    className="rounded-xl border border-border bg-card p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-foreground">
                          {reg.full_name}{' '}
                          <span className="text-xs font-normal text-muted-foreground">
                            {reg.phone} · {reg.area}
                          </span>
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {reg.kind === 'volunteer'
                            ? [reg.availability, reg.interests]
                                .filter(Boolean)
                                .join(' · ') ||
                              t('admin.registrations.noAvailability')
                            : [
                                reg.monthly_capacity
                                  ? t('admin.registrations.capacity', {
                                      amount:
                                        reg.monthly_capacity.toLocaleString(),
                                    })
                                  : null,
                                reg.zakat_interest
                                  ? t('admin.registrations.zakatInterest')
                                  : null,
                              ]
                                .filter(Boolean)
                                .join(' · ') ||
                              t('admin.registrations.noCapacity')}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {t('admin.registrations.account')}{' '}
                          {reg.account_linked
                            ? t('admin.registrations.accountLinked', {
                                email: reg.account_email ?? '—',
                              })
                            : t('admin.registrations.accountNone')}
                        </p>
                        {reg.review_note && (
                          <p className="mt-1 text-xs text-muted-foreground">
                            {t('admin.registrations.reviewNote', {
                              note: reg.review_note,
                            })}
                          </p>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusChip[reg.status]}`}
                        >
                          {t(`status.${reg.status}`)}
                        </span>
                        {reg.status === 'pending' && (
                          <>
                            <Button
                              size="sm"
                              onClick={() => handleReview(reg, true)}
                            >
                              {t('admin.registrations.approve')}
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleReview(reg, false)}
                            >
                              {t('admin.registrations.reject')}
                            </Button>
                          </>
                        )}
                        {reg.status === 'approved' && (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={!reg.account_linked}
                              title={
                                reg.account_linked
                                  ? undefined
                                  : t('admin.registrations.noAccountTooltip')
                              }
                              onClick={() => {
                                setAssignFor(reg)
                                handlePickKind('verify_elderly_case')
                              }}
                            >
                              {t('admin.registrations.assignWork')}
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleReview(reg, false)}
                            >
                              {t('admin.registrations.deactivate')}
                            </Button>
                          </>
                        )}
                      </div>
                    </div>

                    {assignFor?.id === reg.id && (
                      <form
                        onSubmit={handleAssign}
                        className="mt-4 space-y-3 rounded-lg border border-border bg-background p-4"
                      >
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <select
                            value={assignKind}
                            onChange={e =>
                              handlePickKind(e.target.value as AssignmentKind)
                            }
                            className="rounded-lg border border-input bg-background px-3 py-2 text-sm"
                          >
                            {ASSIGNMENT_KINDS.map(k => (
                              <option key={k} value={k}>
                                {t(`join.kind.${k}`)}
                              </option>
                            ))}
                          </select>
                          <select
                            required
                            value={assignTargetId}
                            onChange={e => setAssignTargetId(e.target.value)}
                            className="rounded-lg border border-input bg-background px-3 py-2 text-sm"
                          >
                            <option value="">
                              {targetsLoading
                                ? t('admin.registrations.loadingTargets')
                                : targetOptions.length === 0
                                  ? t('admin.registrations.noTargets')
                                  : t('admin.registrations.selectTarget')}
                            </option>
                            {targetOptions.map(o => (
                              <option key={o.id} value={o.id}>
                                {o.label}
                              </option>
                            ))}
                          </select>
                        </div>
                        <input
                          value={assignNote}
                          onChange={e => setAssignNote(e.target.value)}
                          placeholder={t(
                            'admin.registrations.instructionsPlaceholder'
                          )}
                          className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                        />
                        <div className="flex gap-2">
                          <Button type="submit" disabled={!assignTargetId}>
                            {t('admin.registrations.createAssignment')}
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => setAssignFor(null)}
                          >
                            {t('common.cancel')}
                          </Button>
                        </div>
                      </form>
                    )}
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </ConsoleShell>
  )
}
