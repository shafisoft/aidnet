import type {
  AssignmentTargetContext,
  CampaignContext,
  CaseVerifyContext,
  DeliveryContext,
  MyAssignment,
} from '@/types'

// target_context jsonb is one of three shapes, selected by the assignment's
// kind (PII minimization is decided server-side). TypeScript can't correlate
// the two fields on their own, so each consumer narrows through these pure
// helpers instead of casting inline.

export function caseVerifyContext(a: MyAssignment): CaseVerifyContext | null {
  return a.kind === 'verify_elderly_case'
    ? (a.target_context as CaseVerifyContext | null)
    : null
}

export function campaignContext(a: MyAssignment): CampaignContext | null {
  return a.kind === 'verify_campaign' || a.kind === 'support_campaign'
    ? (a.target_context as CampaignContext | null)
    : null
}

export function deliveryContext(a: MyAssignment): DeliveryContext | null {
  return a.kind === 'confirm_allowance_delivery'
    ? (a.target_context as DeliveryContext | null)
    : null
}

/** Short human label for the assignment's target, whatever its kind. */
export function assignmentTargetLabel(a: MyAssignment): string {
  const caseCtx = caseVerifyContext(a)
  if (caseCtx) return `${caseCtx.display_name} (${caseCtx.area})`
  const deliveryCtx = deliveryContext(a)
  if (deliveryCtx)
    return `${deliveryCtx.case_display_name} — ${deliveryCtx.billing_month.slice(0, 7)} · ৳${deliveryCtx.amount.toLocaleString()}`
  const campCtx = campaignContext(a)
  if (campCtx) return campCtx.title
  return a.target_id ?? 'Assignment'
}

export type { AssignmentTargetContext }
