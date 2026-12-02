import { describe, expect, it, vi } from 'vitest'
import { ElderlyService } from './ElderlyService'
import type { ElderlyRepository } from '@/repositories/ElderlyRepository'
import { mockRepository } from '@/testing/mockRpcClient'
import type { PublicElderlyCaseDetail } from '@/types'

const sampleCase: PublicElderlyCaseDetail = {
  id: 'case-1',
  display_name: 'Abdul Kadir',
  age: 72,
  gender: 'male',
  area: 'Mirpur, Dhaka',
  story: 'Needs monthly medicine',
  photo_url: null,
  monthly_target: 3000,
  committed_amount: 1500,
  currency: 'BDT',
  is_zakat_eligible: false,
  status: 'active',
  sponsor_count: 1,
  can_view_private: false,
  full_name: null,
  phone: null,
  full_address: null,
  payment_details: null,
  my_sponsorship_id: null,
  my_monthly_amount: null,
  my_sponsorship_status: null,
  created_at: '2026-12-01T00:00:00Z',
}

describe('ElderlyService', () => {
  it('unwraps single-row array from getPublicCase', async () => {
    const getPublicCase = vi
      .fn()
      .mockResolvedValue({ data: [sampleCase], error: null })
    const svc = new ElderlyService(
      mockRepository<ElderlyRepository>({ getPublicCase })
    )
    const res = await svc.getPublicCase('case-1')
    expect(res).toEqual({ data: sampleCase, error: null })
  })

  it('returns null when getPublicCase returns empty array', async () => {
    const getPublicCase = vi.fn().mockResolvedValue({ data: [], error: null })
    const svc = new ElderlyService(
      mockRepository<ElderlyRepository>({ getPublicCase })
    )
    const res = await svc.getPublicCase('missing')
    expect(res).toEqual({ data: null, error: null })
  })

  it('propagates error from getPublicCase', async () => {
    const getPublicCase = vi
      .fn()
      .mockResolvedValue({ data: null, error: 'Not found' })
    const svc = new ElderlyService(
      mockRepository<ElderlyRepository>({ getPublicCase })
    )
    const res = await svc.getPublicCase('case-1')
    expect(res).toEqual({ data: null, error: 'Not found' })
  })
})
