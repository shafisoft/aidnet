import { describe, expect, it } from 'vitest'
import { RegistrationRepository } from './RegistrationRepository'
import { createMockRpcGateway } from '@/testing/mockRpcClient'

describe('RegistrationRepository', () => {
  it('calls submit_supporter_registration coercing optional fields to null', async () => {
    const gw = createMockRpcGateway({
      submit_supporter_registration: { data: 'reg-1' },
    })
    const repo = new RegistrationRepository(gw)
    const res = await repo.submitRegistration({
      kind: 'volunteer',
      full_name: 'Rahim Uddin',
      phone: '01712-345678',
      area: 'Mirpur, Dhaka',
    })
    expect(res).toEqual({ data: 'reg-1', error: null })
    expect(gw.callsTo('submit_supporter_registration')[0].params).toEqual({
      p_kind: 'volunteer',
      p_full_name: 'Rahim Uddin',
      p_phone: '01712-345678',
      p_area: 'Mirpur, Dhaka',
      p_availability: null,
      p_interests: null,
      p_monthly_capacity: null,
      p_zakat_interest: null,
      p_turnstile_token: null,
    })
  })

  it('calls submit_supporter_registration with donor intent fields', async () => {
    const gw = createMockRpcGateway({
      submit_supporter_registration: { data: 'reg-2' },
    })
    const repo = new RegistrationRepository(gw)
    await repo.submitRegistration({
      kind: 'donor',
      full_name: 'Ayesha Akter',
      phone: '01912345678',
      area: 'Dhanmondi',
      monthly_capacity: 2000,
      zakat_interest: true,
      turnstile_token: 'tok-1',
    })
    expect(gw.callsTo('submit_supporter_registration')[0].params).toEqual({
      p_kind: 'donor',
      p_full_name: 'Ayesha Akter',
      p_phone: '01912345678',
      p_area: 'Dhanmondi',
      p_availability: null,
      p_interests: null,
      p_monthly_capacity: 2000,
      p_zakat_interest: true,
      p_turnstile_token: 'tok-1',
    })
  })

  it('calls get_my_registrations without params', async () => {
    const gw = createMockRpcGateway({ get_my_registrations: { data: [] } })
    const repo = new RegistrationRepository(gw)
    await repo.getMyRegistrations()
    expect(gw.callsTo('get_my_registrations')[0].params).toBeUndefined()
  })

  it('calls get_my_assignments without params', async () => {
    const gw = createMockRpcGateway({ get_my_assignments: { data: [] } })
    const repo = new RegistrationRepository(gw)
    await repo.getMyAssignments()
    expect(gw.callsTo('get_my_assignments')[0].params).toBeUndefined()
  })

  it('calls submit_assignment_report coercing optionals to null', async () => {
    const gw = createMockRpcGateway({
      submit_assignment_report: { data: null },
    })
    const repo = new RegistrationRepository(gw)
    const res = await repo.submitAssignmentReport({
      assignment_id: 'asg-1',
      findings: 'Visited; family is genuine',
      recommendation: 'proceed',
    })
    expect(res).toEqual({ data: null, error: null })
    expect(gw.callsTo('submit_assignment_report')[0].params).toEqual({
      p_assignment_id: 'asg-1',
      p_findings: 'Visited; family is genuine',
      p_recommendation: 'proceed',
      p_photo_urls: null,
    })
  })
})
