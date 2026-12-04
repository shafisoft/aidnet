import { describe, expect, it, vi } from 'vitest'
import { SystemRegistrationService } from './SystemRegistrationService'
import type { SystemRegistrationRepository } from '@/repositories/SystemRegistrationRepository'
import { mockRepository } from '@/testing/mockRpcClient'

describe('SystemRegistrationService', () => {
  it('defaults null listRegistrations response to empty array', async () => {
    const listRegistrations = vi
      .fn()
      .mockResolvedValue({ data: null, error: null })
    const svc = new SystemRegistrationService(
      mockRepository<SystemRegistrationRepository>({ listRegistrations })
    )
    const res = await svc.listRegistrations('volunteer', 'pending')
    expect(res).toEqual({ data: [], error: null })
  })

  it('delegates reviewRegistration to repo', async () => {
    const reviewRegistration = vi
      .fn()
      .mockResolvedValue({ data: null, error: null })
    const svc = new SystemRegistrationService(
      mockRepository<SystemRegistrationRepository>({ reviewRegistration })
    )
    await svc.reviewRegistration('reg-1', true)
    expect(reviewRegistration).toHaveBeenCalledWith('reg-1', true, undefined)
  })

  it('delegates createAssignment to repo', async () => {
    const createAssignment = vi
      .fn()
      .mockResolvedValue({ data: 'asg-1', error: null })
    const svc = new SystemRegistrationService(
      mockRepository<SystemRegistrationRepository>({ createAssignment })
    )
    const dto = {
      registration_id: 'reg-1',
      kind: 'verify_campaign' as const,
      target_id: 'camp-1',
      note: 'Check claim',
    }
    const res = await svc.createAssignment(dto)
    expect(res).toEqual({ data: 'asg-1', error: null })
    expect(createAssignment).toHaveBeenCalledWith(dto)
  })

  it('defaults null listAssignments response to empty array', async () => {
    const listAssignments = vi
      .fn()
      .mockResolvedValue({ data: null, error: null })
    const svc = new SystemRegistrationService(
      mockRepository<SystemRegistrationRepository>({ listAssignments })
    )
    const res = await svc.listAssignments('submitted')
    expect(res).toEqual({ data: [], error: null })
  })

  it('delegates updateAssignment to repo', async () => {
    const updateAssignment = vi
      .fn()
      .mockResolvedValue({ data: null, error: null })
    const svc = new SystemRegistrationService(
      mockRepository<SystemRegistrationRepository>({ updateAssignment })
    )
    await svc.updateAssignment('asg-1', 'complete', 'Verified')
    expect(updateAssignment).toHaveBeenCalledWith(
      'asg-1',
      'complete',
      'Verified'
    )
  })
})
