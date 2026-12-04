import { describe, expect, it } from 'vitest'
import { SystemRegistrationRepository } from './SystemRegistrationRepository'
import { createMockRpcGateway } from '@/testing/mockRpcClient'

describe('SystemRegistrationRepository', () => {
  it('calls system_list_registrations with kind and status', async () => {
    const gw = createMockRpcGateway({
      system_list_registrations: { data: [] },
    })
    const repo = new SystemRegistrationRepository(gw)
    await repo.listRegistrations('volunteer', 'pending')
    expect(gw.callsTo('system_list_registrations')[0].params).toEqual({
      p_kind: 'volunteer',
      p_status: 'pending',
    })
  })

  it('calls system_list_registrations with null filters', async () => {
    const gw = createMockRpcGateway({
      system_list_registrations: { data: [] },
    })
    const repo = new SystemRegistrationRepository(gw)
    await repo.listRegistrations(null, null)
    expect(gw.callsTo('system_list_registrations')[0].params).toEqual({
      p_kind: null,
      p_status: null,
    })
  })

  it('calls system_review_registration with approve flag and note', async () => {
    const gw = createMockRpcGateway({
      system_review_registration: { data: null },
    })
    const repo = new SystemRegistrationRepository(gw)
    await repo.reviewRegistration('reg-1', false, 'Moved abroad')
    expect(gw.callsTo('system_review_registration')[0].params).toEqual({
      p_registration_id: 'reg-1',
      p_approve: false,
      p_note: 'Moved abroad',
    })
  })

  it('calls system_create_assignment with kind and target', async () => {
    const gw = createMockRpcGateway({
      system_create_assignment: { data: 'asg-1' },
    })
    const repo = new SystemRegistrationRepository(gw)
    const res = await repo.createAssignment({
      registration_id: 'reg-1',
      kind: 'verify_elderly_case',
      target_id: 'case-1',
    })
    expect(res).toEqual({ data: 'asg-1', error: null })
    expect(gw.callsTo('system_create_assignment')[0].params).toEqual({
      p_registration_id: 'reg-1',
      p_kind: 'verify_elderly_case',
      p_target_id: 'case-1',
      p_note: null,
    })
  })

  it('calls system_list_assignments with status and pagination', async () => {
    const gw = createMockRpcGateway({
      system_list_assignments: { data: [] },
    })
    const repo = new SystemRegistrationRepository(gw)
    await repo.listAssignments('submitted')
    expect(gw.callsTo('system_list_assignments')[0].params).toEqual({
      p_status: 'submitted',
      p_limit: 200,
      p_offset: 0,
    })
  })

  it('calls system_update_assignment with decision and note', async () => {
    const gw = createMockRpcGateway({
      system_update_assignment: { data: null },
    })
    const repo = new SystemRegistrationRepository(gw)
    await repo.updateAssignment('asg-1', 'dismiss', 'Volunteer unavailable')
    expect(gw.callsTo('system_update_assignment')[0].params).toEqual({
      p_assignment_id: 'asg-1',
      p_decision: 'dismiss',
      p_note: 'Volunteer unavailable',
    })
  })
})
