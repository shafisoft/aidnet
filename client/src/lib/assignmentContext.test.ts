import { describe, expect, it } from 'vitest'
import {
  assignmentTargetLabel,
  campaignContext,
  caseVerifyContext,
  deliveryContext,
} from './assignmentContext'
import type { MyAssignment } from '@/types'

function asAssignment(
  partial: Pick<MyAssignment, 'kind' | 'target_context'> & Partial<MyAssignment>
): MyAssignment {
  return {
    id: 'asg-1',
    status: 'assigned',
    note: null,
    target_id: 't-1',
    report_findings: null,
    report_recommendation: null,
    report_photo_urls: null,
    submitted_at: null,
    completed_at: null,
    completion_note: null,
    created_at: '2026-12-04T00:00:00Z',
    ...partial,
  }
}

describe('assignmentContext narrowing helpers', () => {
  const caseAssignment = asAssignment({
    kind: 'verify_elderly_case',
    target_context: {
      display_name: 'Rahima Khatun',
      age: 68,
      gender: 'female',
      area: 'Mirpur',
      story: 'Widowed',
      photo_url: null,
      monthly_target: 3000,
      currency: 'BDT',
      is_zakat_eligible: true,
      case_status: 'pending_review',
      full_name: 'Rahima K. Full',
      phone: '01711999999',
      full_address: 'Mirpur 10',
      national_id: '1234567890',
      payment_details: null,
    },
  })

  const campaignAssignment = asAssignment({
    kind: 'verify_campaign',
    target_context: {
      title: 'Tuition Fund',
      slug: 'tuition-fund',
      description: null,
      goal_amount: 20000,
      currency: 'BDT',
      campaign_status: 'pending_review',
      org_name: 'Demo Organization',
    },
  })

  const deliveryAssignment = asAssignment({
    kind: 'confirm_allowance_delivery',
    target_context: {
      case_display_name: 'Jomila Begum',
      full_name: 'Jomila B. Full',
      phone: '01711888888',
      full_address: 'Uttara Sector 4',
      area: 'Uttara',
      case_status: 'fully_sponsored',
      billing_month: '2026-12-01',
      amount: 3000,
      currency: 'BDT',
      payment_status: 'pending',
    },
  })

  it('narrow each kind to their own context and null for the others', () => {
    expect(caseVerifyContext(caseAssignment)?.display_name).toBe(
      'Rahima Khatun'
    )
    expect(caseVerifyContext(campaignAssignment)).toBeNull()
    expect(campaignContext(campaignAssignment)?.org_name).toBe(
      'Demo Organization'
    )
    expect(campaignContext(deliveryAssignment)).toBeNull()
    expect(deliveryContext(deliveryAssignment)?.amount).toBe(3000)
    expect(deliveryContext(caseAssignment)).toBeNull()
  })

  it('builds a kind-aware target label', () => {
    expect(assignmentTargetLabel(caseAssignment)).toBe('Rahima Khatun (Mirpur)')
    expect(assignmentTargetLabel(campaignAssignment)).toBe('Tuition Fund')
    expect(assignmentTargetLabel(deliveryAssignment)).toBe(
      'Jomila Begum — 2026-12 · ৳3,000'
    )
  })

  it('falls back to the target id when context is missing', () => {
    const empty = asAssignment({
      kind: 'verify_campaign',
      target_context: null,
    })
    expect(assignmentTargetLabel(empty)).toBe('t-1')
    expect(campaignContext(empty)).toBeNull()
  })
})
