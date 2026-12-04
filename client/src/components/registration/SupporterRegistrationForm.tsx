'use client'

import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Turnstile } from '@/components/campaign/Turnstile'
import { Button } from '@/components/ui/button'
import type { SubmitSupporterRegistrationDto, SupporterKind } from '@/types'

const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? ''

export interface RegistrationSubmitResult {
  id: string | null
  error: string | null
}

interface SupporterRegistrationFormProps {
  kind: SupporterKind
  /** Returns the registration reference id (for the success screen) or an error. */
  onSubmit: (
    dto: SubmitSupporterRegistrationDto
  ) => Promise<RegistrationSubmitResult>
}

const inputClass =
  'w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground'

/**
 * The public "get involved" form (volunteer or donor). Works for anonymous
 * visitors — Turnstile + server-side IP rate limiting guard the open endpoint.
 */
export function SupporterRegistrationForm({
  kind,
  onSubmit,
}: SupporterRegistrationFormProps) {
  const { t } = useTranslation()
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [area, setArea] = useState('')
  const [availability, setAvailability] = useState('')
  const [interests, setInterests] = useState('')
  const [monthlyCapacity, setMonthlyCapacity] = useState('')
  const [zakatInterest, setZakatInterest] = useState(false)
  const [token, setToken] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [referenceId, setReferenceId] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (kind === 'donor' && monthlyCapacity && Number(monthlyCapacity) <= 0) {
      setError(t('join.form.capacityError'))
      return
    }
    setSubmitting(true)
    const res = await onSubmit({
      kind,
      full_name: fullName.trim(),
      phone: phone.trim(),
      area: area.trim(),
      availability: kind === 'volunteer' ? availability.trim() || null : null,
      interests: kind === 'volunteer' ? interests.trim() || null : null,
      monthly_capacity:
        kind === 'donor' && monthlyCapacity ? Number(monthlyCapacity) : null,
      zakat_interest: kind === 'donor' ? zakatInterest : null,
      turnstile_token: token,
    })
    setSubmitting(false)
    if (res.error) {
      setError(res.error)
      return
    }
    setReferenceId(res.id)
  }

  if (referenceId) {
    return (
      <div className="rounded-xl border border-border bg-card p-8 text-center">
        <p className="text-2xl">✅</p>
        <h3 className="mt-2 text-lg font-semibold text-foreground">
          {t('join.success.title')}
        </h3>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
          {t('join.success.body', { phone })}{' '}
          <code className="rounded bg-muted px-1.5 py-0.5 text-xs text-foreground">
            {referenceId.slice(0, 8)}
          </code>
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          {t('join.success.bengali')}
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-medium text-foreground">
            {t('join.form.name')} <span className="text-destructive">*</span>
          </label>
          <input
            required
            value={fullName}
            onChange={e => setFullName(e.target.value)}
            placeholder={t('join.form.namePlaceholder')}
            className={inputClass}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-foreground">
            {t('join.form.phone')} <span className="text-destructive">*</span>
          </label>
          <input
            required
            type="tel"
            value={phone}
            onChange={e => setPhone(e.target.value)}
            placeholder="01XXXXXXXXX"
            className={inputClass}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-foreground">
            {t('join.form.area')} <span className="text-destructive">*</span>
          </label>
          <input
            required
            value={area}
            onChange={e => setArea(e.target.value)}
            placeholder={t('join.form.areaPlaceholder')}
            className={inputClass}
          />
        </div>
        {kind === 'volunteer' ? (
          <>
            <div>
              <label className="mb-1 block text-xs font-medium text-foreground">
                {t('join.form.availability')}
              </label>
              <input
                value={availability}
                onChange={e => setAvailability(e.target.value)}
                placeholder={t('join.form.availabilityPlaceholder')}
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-foreground">
                {t('join.form.interests')}
              </label>
              <input
                value={interests}
                onChange={e => setInterests(e.target.value)}
                placeholder={t('join.form.interestsPlaceholder')}
                className={inputClass}
              />
            </div>
          </>
        ) : (
          <>
            <div>
              <label className="mb-1 block text-xs font-medium text-foreground">
                {t('join.form.monthlyCapacity')}
              </label>
              <input
                type="number"
                min={1}
                step="any"
                value={monthlyCapacity}
                onChange={e => setMonthlyCapacity(e.target.value)}
                placeholder={t('join.form.monthlyCapacityPlaceholder')}
                className={inputClass}
              />
            </div>
            <label className="mt-6 flex items-center gap-2 text-sm text-foreground">
              <input
                type="checkbox"
                checked={zakatInterest}
                onChange={e => setZakatInterest(e.target.checked)}
              />
              {t('join.form.zakatInterest')}
            </label>
          </>
        )}
      </div>

      <p className="text-xs text-muted-foreground">
        {kind === 'volunteer'
          ? t('join.form.volunteerNote')
          : t('join.form.donorNote')}{' '}
        <span className="text-foreground">{t('join.form.footnote')}</span>
      </p>

      {TURNSTILE_SITE_KEY && (
        <Turnstile siteKey={TURNSTILE_SITE_KEY} onToken={setToken} />
      )}

      {error && <p className="text-xs text-destructive">{error}</p>}

      <Button type="submit" disabled={submitting}>
        {submitting
          ? t('join.form.submitting')
          : kind === 'volunteer'
            ? t('join.form.submitVolunteer')
            : t('join.form.submitDonor')}
      </Button>
    </form>
  )
}
