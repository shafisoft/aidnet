import { BaseRepository } from './BaseRepository'
import { Rpc } from '@/types/rpc'
import type {
  AssignmentStatus,
  CreateAssignmentDto,
  ServiceData,
  SupporterKind,
  SupporterRegistrationStatus,
  SystemAssignment,
  SystemRegistration,
} from '@/types'

export class SystemRegistrationRepository extends BaseRepository {
  async listRegistrations(
    kind?: SupporterKind | null,
    status?: SupporterRegistrationStatus | null
  ): Promise<ServiceData<SystemRegistration[]>> {
    return this.callRpc<SystemRegistration[]>(
      Rpc.SystemRegistration.ListRegistrations,
      {
        p_kind: kind ?? null,
        p_status: status ?? null,
      }
    )
  }

  async reviewRegistration(
    registrationId: string,
    approve: boolean,
    note?: string
  ): Promise<ServiceData<null>> {
    return this.callRpc<null>(Rpc.SystemRegistration.ReviewRegistration, {
      p_registration_id: registrationId,
      p_approve: approve,
      p_note: note || null,
    })
  }

  async createAssignment(
    dto: CreateAssignmentDto
  ): Promise<ServiceData<string>> {
    return this.callRpc<string>(Rpc.SystemRegistration.CreateAssignment, {
      p_registration_id: dto.registration_id,
      p_kind: dto.kind,
      p_target_id: dto.target_id,
      p_note: dto.note || null,
    })
  }

  async listAssignments(
    status?: AssignmentStatus | null,
    limit = 200,
    offset = 0
  ): Promise<ServiceData<SystemAssignment[]>> {
    return this.callRpc<SystemAssignment[]>(
      Rpc.SystemRegistration.ListAssignments,
      {
        p_status: status ?? null,
        p_limit: limit,
        p_offset: offset,
      }
    )
  }

  async updateAssignment(
    assignmentId: string,
    decision: 'complete' | 'dismiss',
    note?: string
  ): Promise<ServiceData<null>> {
    return this.callRpc<null>(Rpc.SystemRegistration.UpdateAssignment, {
      p_assignment_id: assignmentId,
      p_decision: decision,
      p_note: note || null,
    })
  }
}
