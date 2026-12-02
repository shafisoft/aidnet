import { describe, expect, it } from 'vitest'
import { SystemElderlyRepository } from './SystemElderlyRepository'
import { createMockRpcGateway } from '@/testing/mockRpcClient'

describe('SystemElderlyRepository', () => {
  it('calls system_list_elderly_cases with status filter', async () => {
    const gw = createMockRpcGateway({ system_list_elderly_cases: { data: [] } })
    const repo = new SystemElderlyRepository(gw)
    await repo.listCases('pending_review')
    expect(gw.callsTo('system_list_elderly_cases')[0].params).toEqual({
      p_status: 'pending_review',
    })
  })

  it('calls system_review_elderly_case with approve flag and note', async () => {
    const gw = createMockRpcGateway({
      system_review_elderly_case: { data: null },
    })
    const repo = new SystemElderlyRepository(gw)
    await repo.reviewCase('case-1', false, 'Duplicate')
    expect(gw.callsTo('system_review_elderly_case')[0].params).toEqual({
      p_case_id: 'case-1',
      p_approve: false,
      p_note: 'Duplicate',
    })
  })

  it('calls system_end_sponsorship to release a lapsed slot', async () => {
    const gw = createMockRpcGateway({ system_end_sponsorship: { data: null } })
    const repo = new SystemElderlyRepository(gw)
    await repo.endSponsorship('sp-1', 'Lapsed 2 months')
    expect(gw.callsTo('system_end_sponsorship')[0].params).toEqual({
      p_sponsorship_id: 'sp-1',
      p_note: 'Lapsed 2 months',
    })
  })

  it('calls system_review_allowance_payment', async () => {
    const gw = createMockRpcGateway({
      system_review_allowance_payment: { data: null },
    })
    const repo = new SystemElderlyRepository(gw)
    await repo.reviewPayment('pay-1', true)
    expect(gw.callsTo('system_review_allowance_payment')[0].params).toEqual({
      p_payment_id: 'pay-1',
      p_approve: true,
      p_note: null,
    })
  })
})
