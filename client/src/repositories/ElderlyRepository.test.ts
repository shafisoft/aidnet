import { describe, expect, it } from 'vitest'
import { ElderlyRepository } from './ElderlyRepository'
import { createMockRpcGateway } from '@/testing/mockRpcClient'

describe('ElderlyRepository', () => {
  it('calls get_public_elderly_cases with pagination params', async () => {
    const gw = createMockRpcGateway({ get_public_elderly_cases: { data: [] } })
    const repo = new ElderlyRepository(gw)
    await repo.getPublicCases(12, 24)
    expect(gw.callsTo('get_public_elderly_cases')[0].params).toEqual({
      p_limit: 12,
      p_offset: 24,
      p_zakat_only: false,
    })
  })

  it('calls get_public_elderly_case with case id', async () => {
    const gw = createMockRpcGateway({ get_public_elderly_case: { data: [] } })
    const repo = new ElderlyRepository(gw)
    await repo.getPublicCase('case-1')
    expect(gw.callsTo('get_public_elderly_case')[0].params).toEqual({
      p_case_id: 'case-1',
    })
  })

  it('calls submit_elderly_case_request coercing optional fields to null', async () => {
    const gw = createMockRpcGateway({
      submit_elderly_case_request: { data: 'req-1' },
    })
    const repo = new ElderlyRepository(gw)
    const res = await repo.submitCaseRequest({
      display_name: 'Abdul Kadir',
      area: 'Mirpur, Dhaka',
      story: 'Needs monthly medicine',
    })
    expect(res).toEqual({ data: 'req-1', error: null })
    expect(gw.callsTo('submit_elderly_case_request')[0].params).toEqual({
      p_display_name: 'Abdul Kadir',
      p_age: null,
      p_gender: null,
      p_area: 'Mirpur, Dhaka',
      p_story: 'Needs monthly medicine',
      p_phone: null,
      p_monthly_target: 3000,
    })
  })

  it('calls commit_elderly_sponsorship with amount and optional note', async () => {
    const gw = createMockRpcGateway({
      commit_elderly_sponsorship: { data: 'sp-1' },
    })
    const repo = new ElderlyRepository(gw)
    const res = await repo.commitSponsorship('case-1', 1500)
    expect(res).toEqual({ data: 'sp-1', error: null })
    expect(gw.callsTo('commit_elderly_sponsorship')[0].params).toEqual({
      p_case_id: 'case-1',
      p_monthly_amount: 1500,
      p_note: null,
    })
  })

  it('calls report_allowance_payment with defaults', async () => {
    const gw = createMockRpcGateway({
      report_allowance_payment: { data: 'pay-1' },
    })
    const repo = new ElderlyRepository(gw)
    await repo.reportAllowancePayment({
      sponsorship_id: 'sp-1',
      billing_month: '2026-12-01',
      amount: 1500,
    })
    expect(gw.callsTo('report_allowance_payment')[0].params).toEqual({
      p_sponsorship_id: 'sp-1',
      p_billing_month: '2026-12-01',
      p_amount: 1500,
      p_method: 'bkash',
      p_reference: null,
      p_note: null,
    })
  })
})
