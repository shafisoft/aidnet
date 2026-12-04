'use client'

import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'

interface CommitSponsorshipDialogProps {
  open: boolean
  caseName: string
  remaining: number
  onClose: () => void
  onSubmit: (amount: number, note?: string) => Promise<string | null>
}

export function CommitSponsorshipDialog({
  open,
  caseName,
  remaining,
  onClose,
  onSubmit,
}: CommitSponsorshipDialogProps) {
  const { t } = useTranslation()
  const half = Math.max(500, Math.round(remaining / 2 / 500) * 500)
  const presets = Array.from(
    new Set([remaining, half, 1000, 500].filter(v => v > 0 && v <= remaining))
  )

  const [amount, setAmount] = useState<string>(String(remaining))
  const [note, setNote] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!open) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const num = Number(amount)
    if (!Number.isFinite(num) || num <= 0 || num > remaining) {
      setError(
        t('sponsorships.commit.amountError', {
          max: remaining.toLocaleString(),
        })
      )
      return
    }
    setSubmitting(true)
    setError(null)
    const err = await onSubmit(num, note.trim() || undefined)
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
          {t('sponsorships.commit.title', { name: caseName })}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {t('sponsorships.commit.subtitle', {
            remaining: remaining.toLocaleString(),
          })}
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="flex flex-wrap gap-2">
            {presets.map(val => (
              <button
                key={val}
                type="button"
                onClick={() => setAmount(String(val))}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                  Number(amount) === val
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-background text-foreground hover:bg-muted'
                }`}
              >
                {val === remaining
                  ? t('sponsorships.commit.full', {
                      amount: val.toLocaleString(),
                    })
                  : `৳${val.toLocaleString()}`}
              </button>
            ))}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-foreground">
              {t('sponsorships.commit.amount')}
            </label>
            <input
              type="number"
              min={1}
              max={remaining}
              step="any"
              required
              value={amount}
              onChange={e => setAmount(e.target.value)}
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-foreground">
              {t('sponsorships.commit.note')}
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={e => setNote(e.target.value)}
              placeholder={t('sponsorships.commit.notePlaceholder')}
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
                ? t('sponsorships.commit.submitting')
                : t('sponsorships.commit.submit')}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
