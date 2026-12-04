'use client'

import Link from 'next/link'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import {
  campaignContext,
  caseVerifyContext,
  deliveryContext,
} from '@/lib/assignmentContext'
import type { AssignmentStatus, MyAssignment } from '@/types'

interface AssignmentCardProps {
  assignment: MyAssignment
  onReport: (assignment: MyAssignment) => void
  onQuickConfirm: (
    assignment: MyAssignment,
    recommendation: 'received' | 'not_received'
  ) => void
}

const statusChip: Record<AssignmentStatus, string> = {
  assigned: 'bg-primary/10 text-primary',
  submitted: 'bg-warning/10 text-warning',
  completed: 'bg-success/15 text-success',
  dismissed: 'bg-muted text-muted-foreground',
}

export function AssignmentCard({
  assignment: a,
  onReport,
  onQuickConfirm,
}: AssignmentCardProps) {
  const { t } = useTranslation()
  // The context shape follows the assignment kind; narrow per kind.
  const caseCtx = caseVerifyContext(a)
  const campCtx = campaignContext(a)
  const deliveryCtx = deliveryContext(a)

  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-semibold text-foreground">
            {t(`join.kind.${a.kind}`)}
          </p>
          {a.note && (
            <p className="mt-1 text-sm text-foreground">
              <span className="text-xs font-medium text-muted-foreground">
                {t('join.assignment.teamNote')}{' '}
              </span>
              {a.note}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusChip[a.status]}`}
          >
            {t(`status.${a.status}`)}
          </span>
          {a.status === 'assigned' &&
            !(a.kind === 'confirm_allowance_delivery') && (
              <Button size="sm" onClick={() => onReport(a)}>
                {t('join.assignment.submitReport')}
              </Button>
            )}
        </div>
      </div>

      {/* Kind-specific target context (PII scope decided server-side) */}
      {caseCtx && (
        <div className="mt-3 space-y-1 border-t border-border pt-3 text-sm">
          <p className="font-medium text-foreground">
            {caseCtx.display_name}
            {caseCtx.age ? `, ${caseCtx.age}` : ''} — {caseCtx.area}
          </p>
          <p className="text-muted-foreground">{caseCtx.story}</p>
          <p className="text-xs text-muted-foreground">
            {t('join.assignment.monthlyNeed', {
              amount: caseCtx.monthly_target.toLocaleString(),
            })}
            {caseCtx.is_zakat_eligible
              ? ` · ${t('sponsorships.zakatEligible')}`
              : ''}
          </p>
          <div className="mt-2 rounded-lg bg-muted/50 p-3 text-xs text-foreground">
            <p>
              <strong>{t('join.assignment.visit')}</strong>{' '}
              {caseCtx.full_name ?? '—'} · {caseCtx.phone ?? '—'}
            </p>
            <p>
              <strong>{t('join.assignment.address')}</strong>{' '}
              {caseCtx.full_address ?? '—'}
            </p>
            {caseCtx.national_id && (
              <p>
                <strong>{t('join.assignment.nid')}</strong>{' '}
                {caseCtx.national_id}
              </p>
            )}
          </div>
        </div>
      )}

      {campCtx && (
        <div className="mt-3 space-y-1 border-t border-border pt-3 text-sm">
          <p className="font-medium text-foreground">{campCtx.title}</p>
          <p className="text-xs text-muted-foreground">
            {campCtx.org_name ?? '—'} ·{' '}
            {t('join.assignment.goal', {
              amount: (campCtx.goal_amount ?? 0).toLocaleString(),
            })}
            {campCtx.slug && a.status !== 'assigned' && (
              <>
                {' · '}
                <Link
                  href={`/campaigns/detail?id=${encodeURIComponent(a.target_id ?? '')}`}
                  className="text-primary hover:underline"
                >
                  {t('join.assignment.openCampaign')}
                </Link>
              </>
            )}
          </p>
          {campCtx.description && (
            <p className="text-muted-foreground">{campCtx.description}</p>
          )}
        </div>
      )}

      {deliveryCtx && (
        <div className="mt-3 space-y-1 border-t border-border pt-3 text-sm">
          <p className="font-medium text-foreground">
            {t('join.assignment.deliveryFor', {
              amount: deliveryCtx.amount.toLocaleString(),
              name: deliveryCtx.case_display_name,
              month: deliveryCtx.billing_month.slice(0, 7),
            })}
          </p>
          <p className="text-xs text-muted-foreground">
            {deliveryCtx.area} · <strong>{deliveryCtx.full_name ?? '—'}</strong>{' '}
            · {deliveryCtx.phone ?? '—'} · {deliveryCtx.full_address ?? '—'}
          </p>
        </div>
      )}

      {/* Delivery confirmations get one-tap actions while open */}
      {a.status === 'assigned' && a.kind === 'confirm_allowance_delivery' && (
        <div className="mt-3 flex gap-2 border-t border-border pt-3">
          <Button size="sm" onClick={() => onQuickConfirm(a, 'received')}>
            {t('join.assignment.received')}
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => onQuickConfirm(a, 'not_received')}
          >
            {t('join.assignment.notReceived')}
          </Button>
        </div>
      )}

      {a.status === 'submitted' && a.report_findings && (
        <div className="mt-3 rounded-lg bg-muted/50 p-3 text-xs text-foreground">
          <p className="font-medium">{t('join.assignment.reportAwaiting')}</p>
          <p className="mt-1 text-muted-foreground">{a.report_findings}</p>
          {a.report_recommendation && (
            <p className="mt-1">
              {t('join.assignment.recommendation')}{' '}
              <strong>
                {t(`join.recommendation.${a.report_recommendation}`)}
              </strong>
            </p>
          )}
          {a.report_photo_urls && (
            <p>
              <a
                href={a.report_photo_urls}
                target="_blank"
                rel="noreferrer"
                className="text-primary hover:underline"
              >
                {t('join.assignment.photos')}
              </a>
            </p>
          )}
        </div>
      )}

      {(a.status === 'completed' || a.status === 'dismissed') && (
        <div className="mt-3 border-t border-border pt-3 text-xs text-muted-foreground">
          {a.completion_note && (
            <p>
              {t('join.assignment.team')} {a.completion_note}
            </p>
          )}
          {a.completed_at && (
            <p className="mt-1">
              {t('join.assignment.closed', {
                date: a.completed_at.slice(0, 10),
              })}
            </p>
          )}
        </div>
      )}
    </div>
  )
}
