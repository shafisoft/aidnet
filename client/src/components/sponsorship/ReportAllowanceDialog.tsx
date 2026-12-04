'use client'

import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import type { ReportAllowancePaymentDto } from '@/types'

interface ReportAllowanceDialogProps {
  open: boolean
  sponsorshipId: string
  caseName: string
  defaultAmount: number
  onClose: () => void
  onSubmit: (dto: ReportAllowancePaymentDto) => Promise<string | null>
}

function currentYearMonth(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  return `${y}-${m}`
}

export function ReportAllowanceDialog({
  open,
  sponsorshipId,
  caseName,
  defaultAmount,
  onClose,
  onSubmit,
}: ReportAllowanceDialogProps) {
  const { t } = useTranslation()
  const [month, setMonth] = useState(currentYearMonth())
  const [amount, setAmount] = useState(String(defaultAmount))
  const [method, setMethod] = useState('bkash')
  const [reference, setReference] = useState('')
  const [note, setNote] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!open) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const num = Number(amount)
    if (!Number.isFinite(num) || num <= 0) {
      setError(t('sponsorships.report.amountError'))
      return
    }
    setSubmitting(true)
    setError(null)
    const err = await onSubmit({
      sponsorship_id: sponsorshipId,
      billing_month: `${month}-01`,
      amount: num,
      method,
      reference: reference.trim() || null,
      note: note.trim() || null,
    })
    setSubmitting(false)
    if (err) {
      setError(err)
    } else {
      onClose()
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-xl"
        onClick={e => e.stopPropagation()}
      >
        <h2 className="text-lg font-semibold text-foreground">
          {t('sponsorships.report.title', { name: caseName })}
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">
          {t('sponsorships.report.subtitle')}
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-foreground">
                {t('sponsorships.report.month')}
              </label>
              <input
                type="month"
                required
                value={month}
                onChange={e => setMonth(e.target.value)}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-foreground">
                {t('sponsorships.report.amount')}
              </label>
              <input
                type="number"
                min={1}
                step="any"
                required
                value={amount}
                onChange={e => setAmount(e.target.value)}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-foreground">
                {t('sponsorships.report.method')}
              </label>
              <select
                value={method}
                onChange={e => setMethod(e.target.value)}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
              >
                <option value="bkash">bKash</option>
                <option value="nagad">Nagad</option>
                <option value="rocket">Rocket</option>
                <option value="bank">{t('sponsorships.report.bank')}</option>
                <option value="cash">{t('sponsorships.report.cash')}</option>
                <option value="other">{t('sponsorships.report.other')}</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-foreground">
                {t('sponsorships.report.transactionId')}
              </label>
              <input
                type="text"
                value={reference}
                onChange={e => setReference(e.target.value)}
                placeholder="TrxID"
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-foreground">
              {t('sponsorships.report.note')}
            </label>
            <input
              type="text"
              value={note}
              onChange={e => setNote(e.target.value)}
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
            />
          </div>

          {error && <p className="text-xs text-destructive">{error}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onClose}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting
                ? t('sponsorships.report.submitting')
                : t('sponsorships.report.submit')}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
