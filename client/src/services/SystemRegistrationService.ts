import { SystemRegistrationRepository } from '@/repositories/SystemRegistrationRepository'
import type {
  AssignmentStatus,
  CreateAssignmentDto,
  ServiceData,
  SupporterKind,
  SupporterRegistrationStatus,
  SystemAssignment,
  SystemRegistration,
} from '@/types'

export class SystemRegistrationService {
  constructor(
    private systemRegistrationRepo: SystemRegistrationRepository = new SystemRegistrationRepository()
  ) {}

  async listRegistrations(
    kind?: SupporterKind | null,
    status?: SupporterRegistrationStatus | null
  ): Promise<ServiceData<SystemRegistration[]>> {
    const res = await this.systemRegistrationRepo.listRegistrations(
      kind,
      status
    )
    return { data: res.data ?? [], error: res.error }
  }

  async reviewRegistration(
    registrationId: string,
    approve: boolean,
    note?: string
  ): Promise<ServiceData<null>> {
    return this.systemRegistrationRepo.reviewRegistration(
      registrationId,
      approve,
      note
    )
  }

  async createAssignment(
    dto: CreateAssignmentDto
  ): Promise<ServiceData<string>> {
    return this.systemRegistrationRepo.createAssignment(dto)
  }

  async listAssignments(
    status?: AssignmentStatus | null
  ): Promise<ServiceData<SystemAssignment[]>> {
    const res = await this.systemRegistrationRepo.listAssignments(status)
    return { data: res.data ?? [], error: res.error }
  }

  async updateAssignment(
    assignmentId: string,
    decision: 'complete' | 'dismiss',
    note?: string
  ): Promise<ServiceData<null>> {
    return this.systemRegistrationRepo.updateAssignment(
      assignmentId,
      decision,
      note
    )
  }
}

export const systemRegistrationService = new SystemRegistrationService()
