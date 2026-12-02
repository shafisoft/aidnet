import { describe, expect, it, vi } from 'vitest'
import { SystemElderlyService } from './SystemElderlyService'
import type { SystemElderlyRepository } from '@/repositories/SystemElderlyRepository'
import { mockRepository } from '@/testing/mockRpcClient'

describe('SystemElderlyService', () => {
  it('defaults null listCases response to empty array', async () => {
    const listCases = vi.fn().mockResolvedValue({ data: null, error: null })
    const svc = new SystemElderlyService(
      mockRepository<SystemElderlyRepository>({ listCases })
    )
    const res = await svc.listCases('pending_review')
    expect(res).toEqual({ data: [], error: null })
  })

  it('delegates endSponsorship to repo', async () => {
    const endSponsorship = vi
      .fn()
      .mockResolvedValue({ data: null, error: null })
    const svc = new SystemElderlyService(
      mockRepository<SystemElderlyRepository>({ endSponsorship })
    )
    await svc.endSponsorship('sp-1', 'Lapsed')
    expect(endSponsorship).toHaveBeenCalledWith('sp-1', 'Lapsed')
  })
})
