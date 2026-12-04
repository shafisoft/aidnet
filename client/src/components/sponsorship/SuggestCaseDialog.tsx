'use client'

import { useState } from 'react'
import { useTranslation } from 'react-i18next'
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
  const { t } = useTranslation()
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
          {t('sponsorships.suggest.title')}
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">
          {t('sponsorships.suggest.subtitle')}
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-foreground">
                {t('sponsorships.suggest.name')}
              </label>
              <input
                type="text"
                required
                value={displayName}
                onChange={e => setDisplayName(e.target.value)}
                placeholder={t('sponsorships.suggest.namePlaceholder')}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-foreground">
                {t('sponsorships.suggest.age')}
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
                {t('sponsorships.suggest.gender')}
              </label>
              <select
                value={gender}
                onChange={e => setGender(e.target.value as ElderlyGender | '')}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
              >
                <option value="">{t('sponsorships.suggest.select')}</option>
                <option value="male">{t('sponsorships.suggest.male')}</option>
                <option value="female">
                  {t('sponsorships.suggest.female')}
                </option>
                <option value="other">{t('sponsorships.suggest.other')}</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-foreground">
                {t('sponsorships.suggest.area')}
              </label>
              <input
                type="text"
                required
                value={area}
                onChange={e => setArea(e.target.value)}
                placeholder={t('sponsorships.suggest.areaPlaceholder')}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-foreground">
                {t('sponsorships.suggest.monthlyNeed')}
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
              {t('sponsorships.suggest.phone')}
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
              {t('sponsorships.suggest.story')}
            </label>
            <textarea
              rows={3}
              required
              value={story}
              onChange={e => setStory(e.target.value)}
              placeholder={t('sponsorships.suggest.storyPlaceholder')}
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
                ? t('sponsorships.suggest.submitting')
                : t('sponsorships.suggest.submit')}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
