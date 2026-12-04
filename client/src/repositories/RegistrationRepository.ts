import { BaseRepository } from './BaseRepository'
import { Rpc } from '@/types/rpc'
import type {
  MyAssignment,
  MyRegistration,
  ServiceData,
  SubmitAssignmentReportDto,
  SubmitSupporterRegistrationDto,
} from '@/types'

export class RegistrationRepository extends BaseRepository {
  async submitRegistration(
    dto: SubmitSupporterRegistrationDto
  ): Promise<ServiceData<string>> {
    return this.callRpc<string>(Rpc.Registration.Submit, {
      p_kind: dto.kind,
      p_full_name: dto.full_name,
      p_phone: dto.phone,
      p_area: dto.area,
      p_availability: dto.availability ?? null,
      p_interests: dto.interests ?? null,
      p_monthly_capacity: dto.monthly_capacity ?? null,
      p_zakat_interest: dto.zakat_interest ?? null,
      p_turnstile_token: dto.turnstile_token ?? null,
    })
  }

  async getMyRegistrations(): Promise<ServiceData<MyRegistration[]>> {
    return this.callRpc<MyRegistration[]>(Rpc.Registration.GetMyRegistrations)
  }

  async getMyAssignments(): Promise<ServiceData<MyAssignment[]>> {
    return this.callRpc<MyAssignment[]>(Rpc.Registration.GetMyAssignments)
  }

  async submitAssignmentReport(
    dto: SubmitAssignmentReportDto
  ): Promise<ServiceData<null>> {
    return this.callRpc<null>(Rpc.Registration.SubmitReport, {
      p_assignment_id: dto.assignment_id,
      p_findings: dto.findings,
      p_recommendation: dto.recommendation ?? null,
      p_photo_urls: dto.photo_urls ?? null,
    })
  }
}
