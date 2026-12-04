import { RegistrationRepository } from '@/repositories/RegistrationRepository'
import type {
  MyAssignment,
  MyRegistration,
  ServiceData,
  SubmitAssignmentReportDto,
  SubmitSupporterRegistrationDto,
} from '@/types'

export class RegistrationService {
  constructor(
    private registrationRepo: RegistrationRepository = new RegistrationRepository()
  ) {}

  async submitRegistration(
    dto: SubmitSupporterRegistrationDto
  ): Promise<ServiceData<string>> {
    return this.registrationRepo.submitRegistration(dto)
  }

  async getMyRegistrations(): Promise<ServiceData<MyRegistration[]>> {
    const res = await this.registrationRepo.getMyRegistrations()
    return { data: res.data ?? [], error: res.error }
  }

  async getMyAssignments(): Promise<ServiceData<MyAssignment[]>> {
    const res = await this.registrationRepo.getMyAssignments()
    return { data: res.data ?? [], error: res.error }
  }

  async submitAssignmentReport(
    dto: SubmitAssignmentReportDto
  ): Promise<ServiceData<null>> {
    return this.registrationRepo.submitAssignmentReport(dto)
  }
}

export const registrationService = new RegistrationService()
