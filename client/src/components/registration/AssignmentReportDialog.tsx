'use client'

import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { assignmentTargetLabel } from '@/lib/assignmentContext'
import type {
  AssignmentRecommendation,
  MyAssignment,
  SubmitAssignmentReportDto,
} from '@/types'

interface AssignmentReportDialogProps {
  open: boolean
  assignment: MyAssignment
  onClose: () => void
  onSubmit: (dto: SubmitAssignmentReportDto) => Promise<string | null>
}

function contextLabel(assignment: MyAssignment): string {
  return assignmentTargetLabel(assignment)
}

const inputClass =
  'w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground'

/**
 * One field report per assignment. The recommendation is validated against
 * the assignment kind on the server (proceed/reject for verification,
 * received/not_received for delivery confirmations).
 */
export function AssignmentReportDialog({
  open,
  assignment,
  onClose,
  onSubmit,
}: AssignmentReportDialogProps) {
  const { t } = useTranslation()
  const [findings, setFindings] = useState('')
  const [recommendation, setRecommendation] = useState('')
  const [photoUrls, setPhotoUrls] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!open) return null

  const isVerify =
    assignment.kind === 'verify_elderly_case' ||
    assignment.kind === 'verify_campaign'
  const isDelivery = assignment.kind === 'confirm_allowance_delivery'

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!findings.trim()) {
      setError(t('join.report.findingsRequired'))
      return
    }
    if (
      (isVerify &&
        recommendation !== 'proceed' &&
        recommendation !== 'reject') ||
      (isDelivery &&
        recommendation !== 'received' &&
        recommendation !== 'not_received')
    ) {
      setError(t('join.report.chooseRecommendation'))
      return
    }
    setSubmitting(true)
    setError(null)
    const err = await onSubmit({
      assignment_id: assignment.id,
      findings: findings.trim(),
      recommendation:
        isVerify || isDelivery
          ? (recommendation as AssignmentRecommendation)
          : null,
      photo_urls: photoUrls.trim() || null,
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
          {t('join.report.title')}
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">
          {contextLabel(assignment)}
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-foreground">
              {t('join.report.findings')}{' '}
              <span className="text-destructive">*</span>
            </label>
            <textarea
              required
              rows={4}
              value={findings}
              onChange={e => setFindings(e.target.value)}
              placeholder={
                isVerify
                  ? t('join.report.placeholderVerify')
                  : isDelivery
                    ? t('join.report.placeholderDelivery')
                    : t('join.report.placeholderSupport')
              }
              className={inputClass}
            />
          </div>

          {(isVerify || isDelivery) && (
            <div>
              <label className="mb-1 block text-xs font-medium text-foreground">
                {t('join.report.recommendation')}{' '}
                <span className="text-destructive">*</span>
              </label>
              <select
                required
                value={recommendation}
                onChange={e => setRecommendation(e.target.value)}
                className={inputClass}
              >
                <option value="">{t('join.report.select')}</option>
                {isVerify && (
                  <>
                    <option value="proceed">{t('join.report.proceed')}</option>
                    <option value="reject">{t('join.report.reject')}</option>
                  </>
                )}
                {isDelivery && (
                  <>
                    <option value="received">
                      {t('join.report.received')}
                    </option>
                    <option value="not_received">
                      {t('join.report.not_received')}
                    </option>
                  </>
                )}
              </select>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-foreground">
              {t('join.report.photo')}
            </label>
            <input
              type="url"
              value={photoUrls}
              onChange={e => setPhotoUrls(e.target.value)}
              placeholder={t('join.report.photoPlaceholder')}
              className={inputClass}
            />
          </div>

          {error && <p className="text-xs text-destructive">{error}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onClose}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting
                ? t('join.report.submitting')
                : t('join.report.submit')}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
