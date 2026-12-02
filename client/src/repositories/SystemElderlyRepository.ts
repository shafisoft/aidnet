import { BaseRepository } from './BaseRepository'
import { Rpc } from '@/types/rpc'
import type {
  AllowancePaymentStatus,
  ElderlyCaseStatus,
  SaveElderlyCaseDto,
  ServiceData,
  SystemAllowancePayment,
  SystemElderlyCase,
} from '@/types'

export class SystemElderlyRepository extends BaseRepository {
  async listCases(
    status?: ElderlyCaseStatus | null
  ): ServiceData<SystemElderlyCase[]> {
    return this.callRpc<SystemElderlyCase[]>(Rpc.SystemElderly.ListCases, {
      p_status: status ?? null,
    })
  }

  async saveCase(dto: SaveElderlyCaseDto): ServiceData<string> {
    return this.callRpc<string>(Rpc.SystemElderly.SaveCase, {
      p_id: dto.id ?? null,
      p_display_name: dto.display_name ?? null,
      p_full_name: dto.full_name ?? null,
      p_age: dto.age ?? null,
      p_gender: dto.gender ?? null,
      p_area: dto.area ?? null,
      p_full_address: dto.full_address ?? null,
      p_phone: dto.phone ?? null,
      p_national_id: dto.national_id ?? null,
      p_story: dto.story ?? null,
      p_photo_url: dto.photo_url ?? null,
      p_monthly_target: dto.monthly_target ?? null,
      p_payment_details: dto.payment_details ?? null,
      p_admin_notes: dto.admin_notes ?? null,
      p_status: dto.status ?? null,
      p_is_zakat_eligible: dto.is_zakat_eligible ?? null,
    })
  }

  async reviewCase(
    caseId: string,
    approve: boolean,
    note?: string
  ): ServiceData<null> {
    return this.callRpc<null>(Rpc.SystemElderly.ReviewCase, {
      p_case_id: caseId,
      p_approve: approve,
      p_note: note || null,
    })
  }

  async endSponsorship(
    sponsorshipId: string,
    note?: string
  ): ServiceData<null> {
    return this.callRpc<null>(Rpc.SystemElderly.EndSponsorship, {
      p_sponsorship_id: sponsorshipId,
      p_note: note || null,
    })
  }

  async listPayments(
    status?: AllowancePaymentStatus | null,
    billingMonth?: string | null
  ): ServiceData<SystemAllowancePayment[]> {
    return this.callRpc<SystemAllowancePayment[]>(
      Rpc.SystemElderly.ListPayments,
      {
        p_status: status ?? null,
        p_billing_month: billingMonth ?? null,
      }
    )
  }

  async reviewPayment(
    paymentId: string,
    approve: boolean,
    note?: string
  ): ServiceData<null> {
    return this.callRpc<null>(Rpc.SystemElderly.ReviewPayment, {
      p_payment_id: paymentId,
      p_approve: approve,
      p_note: note || null,
    })
  }
}
