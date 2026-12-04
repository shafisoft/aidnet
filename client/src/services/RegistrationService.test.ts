import { describe, expect, it, vi } from 'vitest'
import { RegistrationService } from './RegistrationService'
import type { RegistrationRepository } from '@/repositories/RegistrationRepository'
import { mockRepository } from '@/testing/mockRpcClient'

describe('RegistrationService', () => {
  it('delegates submitRegistration to repo', async () => {
    const submitRegistration = vi
      .fn()
      .mockResolvedValue({ data: 'reg-1', error: null })
    const svc = new RegistrationService(
      mockRepository<RegistrationRepository>({ submitRegistration })
    )
    const dto = {
      kind: 'volunteer' as const,
      full_name: 'Rahim Uddin',
      phone: '01712345678',
      area: 'Mirpur',
    }
    const res = await svc.submitRegistration(dto)
    expect(res).toEqual({ data: 'reg-1', error: null })
    expect(submitRegistration).toHaveBeenCalledWith(dto)
  })

  it('defaults null getMyRegistrations response to empty array', async () => {
    const getMyRegistrations = vi
      .fn()
      .mockResolvedValue({ data: null, error: null })
    const svc = new RegistrationService(
      mockRepository<RegistrationRepository>({ getMyRegistrations })
    )
    const res = await svc.getMyRegistrations()
    expect(res).toEqual({ data: [], error: null })
  })

  it('defaults null getMyAssignments response to empty array', async () => {
    const getMyAssignments = vi
      .fn()
      .mockResolvedValue({ data: null, error: null })
    const svc = new RegistrationService(
      mockRepository<RegistrationRepository>({ getMyAssignments })
    )
    const res = await svc.getMyAssignments()
    expect(res).toEqual({ data: [], error: null })
  })

  it('propagates errors from getMyAssignments', async () => {
    const getMyAssignments = vi
      .fn()
      .mockResolvedValue({ data: null, error: 'boom' })
    const svc = new RegistrationService(
      mockRepository<RegistrationRepository>({ getMyAssignments })
    )
    const res = await svc.getMyAssignments()
    expect(res).toEqual({ data: [], error: 'boom' })
  })

  it('delegates submitAssignmentReport to repo', async () => {
    const submitAssignmentReport = vi
      .fn()
      .mockResolvedValue({ data: null, error: null })
    const svc = new RegistrationService(
      mockRepository<RegistrationRepository>({ submitAssignmentReport })
    )
    const dto = {
      assignment_id: 'asg-1',
      findings: 'Visited; genuine',
      recommendation: 'proceed' as const,
    }
    await svc.submitAssignmentReport(dto)
    expect(submitAssignmentReport).toHaveBeenCalledWith(dto)
  })
})
