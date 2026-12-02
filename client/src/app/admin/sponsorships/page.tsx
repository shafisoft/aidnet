'use client'

import { useCallback, useEffect, useState } from 'react'
import { ConsoleShell } from '@/components/layout/ConsoleShell'
import { Button } from '@/components/ui/button'
import { useSystemAdmin } from '@/hooks/useSystemAdmin'
import { systemElderlyService } from '@/services/SystemElderlyService'
import type {
  ElderlyGender,
  SystemAllowancePayment,
  SystemElderlyCase,
} from '@/types'

type AdminTab = 'cases' | 'requests' | 'payments'

export default function AdminSponsorshipsPage() {
  const { isSystemAdmin, loading: adminLoading } = useSystemAdmin()
  const [tab, setTab] = useState<AdminTab>('cases')
  const [cases, setCases] = useState<SystemElderlyCase[]>([])
  const [payments, setPayments] = useState<SystemAllowancePayment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [enlistOpen, setEnlistOpen] = useState(false)

  // Quick enlist form state
  const [displayName, setDisplayName] = useState('')
  const [fullName, setFullName] = useState('')
  const [age, setAge] = useState('')
  const [gender, setGender] = useState<ElderlyGender | ''>('')
  const [area, setArea] = useState('')
  const [phone, setPhone] = useState('')
  const [bkash, setBkash] = useState('')
  const [monthlyTarget, setMonthlyTarget] = useState('3000')
  const [story, setStory] = useState('')
  const [isZakatEligible, setIsZakatEligible] = useState(false)

  const load = useCallback(async () => {
    if (!isSystemAdmin) return
    setLoading(true)
    setError(null)
    const [cRes, pRes] = await Promise.all([
      systemElderlyService.listCases(),
      systemElderlyService.listPayments(),
    ])
    if (cRes.error) setError(cRes.error)
    else setCases(cRes.data ?? [])
    if (!pRes.error) setPayments(pRes.data ?? [])
    setLoading(false)
  }, [isSystemAdmin])

  useEffect(() => {
    if (!adminLoading && isSystemAdmin) void load()
  }, [adminLoading, isSystemAdmin, load])

  const handleEnlist = async (e: React.FormEvent) => {
    e.preventDefault()
    const res = await systemElderlyService.saveCase({
      display_name: displayName.trim(),
      full_name: fullName.trim() || displayName.trim(),
      age: age ? Number(age) : null,
      gender: gender || null,
      area: area.trim(),
      phone: phone.trim() || null,
      monthly_target: Number(monthlyTarget) || 3000,
      story: story.trim(),
      payment_details: bkash.trim() ? { bkash: bkash.trim() } : null,
      is_zakat_eligible: isZakatEligible,
      status: 'active',
    })
    if (res.error) {
      setError(res.error)
      return
    }
    setEnlistOpen(false)
    setDisplayName('')
    setFullName('')
    setAge('')
    setGender('')
    setArea('')
    setPhone('')
    setBkash('')
    setStory('')
    await load()
  }

  const handleReviewCase = async (caseId: string, approve: boolean) => {
    const note = approve
      ? undefined
      : (window.prompt('Rejection reason (required):') ?? '')
    if (!approve && !note?.trim()) return
    const res = await systemElderlyService.reviewCase(caseId, approve, note)
    if (res.error) setError(res.error)
    else await load()
  }

  const handleReleaseSlot = async (sponsorshipId: string) => {
    const res = await systemElderlyService.endSponsorship(
      sponsorshipId,
      'Released by admin'
    )
    if (res.error) setError(res.error)
    else await load()
  }

  const handleReviewPayment = async (paymentId: string, approve: boolean) => {
    const res = await systemElderlyService.reviewPayment(paymentId, approve)
    if (res.error) setError(res.error)
    else await load()
  }

  const pendingRequests = cases.filter(c => c.status === 'pending_review')
  const activeCases = cases.filter(c => c.status !== 'pending_review')
  const pendingPayments = payments.filter(p => p.status === 'pending')

  return (
    <ConsoleShell variant="admin">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Elderly Care</h1>
            <p className="text-sm text-muted-foreground">
              Enlist cases, validate user requests, and confirm monthly
              allowance transfers.
            </p>
          </div>
          <Button onClick={() => setEnlistOpen(v => !v)}>
            {enlistOpen ? 'Close Form' : 'Enlist New Case'}
          </Button>
        </div>

        {error && (
          <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </div>
        )}

        {enlistOpen && (
          <form
            onSubmit={handleEnlist}
            className="space-y-3 rounded-xl border border-border bg-card p-5"
          >
            <h2 className="font-semibold text-foreground">
              Enlist Elderly Case Directly
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input
                required
                placeholder="Display Name *"
                value={displayName}
                onChange={e => setDisplayName(e.target.value)}
                className="rounded-lg border border-input bg-background px-3 py-2 text-sm"
              />
              <input
                placeholder="Full Legal Name (private)"
                value={fullName}
                onChange={e => setFullName(e.target.value)}
                className="rounded-lg border border-input bg-background px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="Area / District *"
                value={area}
                onChange={e => setArea(e.target.value)}
                className="rounded-lg border border-input bg-background px-3 py-2 text-sm"
              />
              <input
                type="number"
                placeholder="Age"
                value={age}
                onChange={e => setAge(e.target.value)}
                className="rounded-lg border border-input bg-background px-3 py-2 text-sm"
              />
              <select
                value={gender}
                onChange={e => setGender(e.target.value as ElderlyGender | '')}
                className="rounded-lg border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="">Gender</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
              <input
                required
                type="number"
                placeholder="Monthly Target (BDT) *"
                value={monthlyTarget}
                onChange={e => setMonthlyTarget(e.target.value)}
                className="rounded-lg border border-input bg-background px-3 py-2 text-sm"
              />
              <input
                placeholder="Phone (private)"
                value={phone}
                onChange={e => setPhone(e.target.value)}
                className="rounded-lg border border-input bg-background px-3 py-2 text-sm"
              />
              <input
                placeholder="bKash number (private)"
                value={bkash}
                onChange={e => setBkash(e.target.value)}
                className="rounded-lg border border-input bg-background px-3 py-2 text-sm sm:col-span-2"
              />
            </div>
            <textarea
              required
              rows={2}
              placeholder="Short story & monthly needs *"
              value={story}
              onChange={e => setStory(e.target.value)}
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
            />
            <label className="flex items-center gap-2 text-sm text-foreground">
              <input
                type="checkbox"
                checked={isZakatEligible}
                onChange={e => setIsZakatEligible(e.target.checked)}
              />
              Zakat eligible
            </label>
            <Button type="submit">Publish Case</Button>
          </form>
        )}

        <div className="flex gap-2 border-b border-border">
          <button
            type="button"
            onClick={() => setTab('cases')}
            className={`border-b-2 px-4 py-2 text-sm font-medium ${
              tab === 'cases'
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground'
            }`}
          >
            Cases ({activeCases.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('requests')}
            className={`border-b-2 px-4 py-2 text-sm font-medium ${
              tab === 'requests'
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground'
            }`}
          >
            Requests ({pendingRequests.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('payments')}
            className={`border-b-2 px-4 py-2 text-sm font-medium ${
              tab === 'payments'
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground'
            }`}
          >
            Monthly Payments ({pendingPayments.length} pending)
          </button>
        </div>

        {loading ? (
          <p className="text-sm text-muted-foreground">Loading...</p>
        ) : tab === 'cases' ? (
          <div className="space-y-4">
            {activeCases.map(c => (
              <div
                key={c.id}
                className="rounded-xl border border-border bg-card p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-foreground">
                      {c.display_name} ({c.area})
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      ৳{c.committed_amount.toLocaleString()} / ৳
                      {c.monthly_target.toLocaleString()} per month · Phone:{' '}
                      {c.phone ?? '—'}
                    </p>
                  </div>
                  <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium capitalize">
                    {c.status.replace('_', ' ')}
                  </span>
                </div>

                {c.sponsors.length > 0 && (
                  <div className="mt-3 space-y-1.5 border-t border-border pt-3">
                    <p className="text-xs font-medium text-muted-foreground">
                      Active Sponsors
                    </p>
                    {c.sponsors.map(sp => (
                      <div
                        key={sp.sponsorship_id}
                        className="flex flex-wrap items-center justify-between gap-2 text-xs"
                      >
                        <span>
                          <strong>{sp.donor_name}</strong> · ৳
                          {sp.monthly_amount.toLocaleString()}/mo · This month:{' '}
                          <span className="capitalize">
                            {sp.current_month_status ?? 'unpaid'}
                          </span>
                        </span>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleReleaseSlot(sp.sponsorship_id)}
                        >
                          Release Slot
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : tab === 'requests' ? (
          pendingRequests.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No pending case requests.
            </p>
          ) : (
            <div className="space-y-3">
              {pendingRequests.map(req => (
                <div
                  key={req.id}
                  className="rounded-xl border border-border bg-card p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="font-semibold text-foreground">
                        {req.display_name}
                        {req.age ? `, ${req.age}` : ''} — {req.area}
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        Suggested: ৳{req.monthly_target.toLocaleString()}/mo ·
                        Phone: {req.phone ?? '—'} · By:{' '}
                        {req.submitter_name ?? 'User'}
                      </p>
                      <p className="mt-2 text-sm text-foreground">
                        {req.story}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={() => handleReviewCase(req.id, true)}
                      >
                        Approve &amp; List
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleReviewCase(req.id, false)}
                      >
                        Reject
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : payments.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No monthly payment reports yet.
          </p>
        ) : (
          <div className="space-y-3">
            {payments.map(p => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4 text-sm"
              >
                <div>
                  <p className="font-medium text-foreground">
                    {p.donor_name} → {p.case_display_name} (
                    {p.billing_month.slice(0, 7)})
                  </p>
                  <p className="text-xs text-muted-foreground">
                    ৳{p.amount.toLocaleString()} via {p.method}
                    {p.reference ? ` · Ref: ${p.reference}` : ''}
                  </p>
                </div>
                {p.status === 'pending' ? (
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      onClick={() => handleReviewPayment(p.id, true)}
                    >
                      Confirm
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleReviewPayment(p.id, false)}
                    >
                      Reject
                    </Button>
                  </div>
                ) : (
                  <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium capitalize">
                    {p.status}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </ConsoleShell>
  )
}
