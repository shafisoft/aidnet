'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import type { ElderlyGender, SubmitElderlyCaseRequestDto } from '@/types'

interface SuggestCaseDialogProps {
  open: boolean
  onClose: () => void
  onSubmit: (dto: SubmitElderlyCaseRequestDto) => Promise<string | null>
}

export function SuggestCaseDialog({
  open,
  onClose,
  onSubmit,
}: SuggestCaseDialogProps) {
  const [displayName, setDisplayName] = useState('')
  const [age, setAge] = useState('')
  const [gender, setGender] = useState<ElderlyGender | ''>('')
  const [area, setArea] = useState('')
  const [phone, setPhone] = useState('')
  const [monthlyTarget, setMonthlyTarget] = useState('3000')
  const [story, setStory] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!open) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    const err = await onSubmit({
      display_name: displayName.trim(),
      age: age ? Number(age) : null,
      gender: gender || null,
      area: area.trim(),
      phone: phone.trim() || null,
      monthly_target: Number(monthlyTarget) || 3000,
      story: story.trim(),
    })
    setSubmitting(false)
    if (err) {
      setError(err)
    } else {
      setDisplayName('')
      setAge('')
      setGender('')
      setArea('')
      setPhone('')
      setStory('')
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
        className="w-full max-w-lg rounded-xl border border-border bg-card p-6 shadow-xl"
        onClick={e => e.stopPropagation()}
      >
        <h2 className="text-lg font-semibold text-foreground">
          Suggest an Elderly Case
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Share basic details. An admin will verify the case offline before
          listing it publicly.
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-foreground">
                Name *
              </label>
              <input
                type="text"
                required
                value={displayName}
                onChange={e => setDisplayName(e.target.value)}
                placeholder="e.g. Abdul Kadir"
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-foreground">
                Age
              </label>
              <input
                type="number"
                min={40}
                max={120}
                value={age}
                onChange={e => setAge(e.target.value)}
                placeholder="70"
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-foreground">
                Gender
              </label>
              <select
                value={gender}
                onChange={e => setGender(e.target.value as ElderlyGender | '')}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
              >
                <option value="">Select</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-foreground">
                Area / District *
              </label>
              <input
                type="text"
                required
                value={area}
                onChange={e => setArea(e.target.value)}
                placeholder="Mirpur, Dhaka"
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-foreground">
                Monthly need (BDT)
              </label>
              <input
                type="number"
                min={500}
                required
                value={monthlyTarget}
                onChange={e => setMonthlyTarget(e.target.value)}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-foreground">
              Contact phone (kept private for admin verification)
            </label>
            <input
              type="text"
              value={phone}
              onChange={e => setPhone(e.target.value)}
              placeholder="01XXXXXXXXX"
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-foreground">
              Short story &amp; monthly needs *
            </label>
            <textarea
              rows={3}
              required
              value={story}
              onChange={e => setStory(e.target.value)}
              placeholder="Briefly describe their situation and what the monthly allowance covers..."
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
            />
          </div>

          {error && <p className="text-xs text-destructive">{error}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit for Review'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
