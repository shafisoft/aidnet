import { BaseRepository } from './BaseRepository'
import { Rpc } from '@/types/rpc'
import type {
  AllowancePayment,
  MyElderlyCaseRequest,
  MySponsorship,
  PublicElderlyCaseDetail,
  PublicElderlyCaseSummary,
  ReportAllowancePaymentDto,
  ServiceData,
  SponsorshipStatus,
  SubmitElderlyCaseRequestDto,
} from '@/types'

export class ElderlyRepository extends BaseRepository {
  async getPublicCases(
    limit = 24,
    offset = 0,
    zakatOnly = false
  ): ServiceData<PublicElderlyCaseSummary[]> {
    return this.callRpc<PublicElderlyCaseSummary[]>(Rpc.PublicElderly.GetMany, {
      p_limit: limit,
      p_offset: offset,
      p_zakat_only: zakatOnly,
    })
  }

  async getPublicCase(caseId: string): ServiceData<PublicElderlyCaseDetail[]> {
    return this.callRpc<PublicElderlyCaseDetail[]>(Rpc.PublicElderly.Get, {
      p_case_id: caseId,
    })
  }

  async submitCaseRequest(
    dto: SubmitElderlyCaseRequestDto
  ): ServiceData<string> {
    return this.callRpc<string>(Rpc.Elderly.SubmitRequest, {
      p_display_name: dto.display_name,
      p_age: dto.age ?? null,
      p_gender: dto.gender ?? null,
      p_area: dto.area,
      p_story: dto.story,
      p_phone: dto.phone ?? null,
      p_monthly_target: dto.monthly_target ?? 3000,
    })
  }

  async getMyCaseRequests(): ServiceData<MyElderlyCaseRequest[]> {
    return this.callRpc<MyElderlyCaseRequest[]>(Rpc.Elderly.GetMyRequests)
  }

  async commitSponsorship(
    caseId: string,
    monthlyAmount: number,
    note?: string
  ): ServiceData<string> {
    return this.callRpc<string>(Rpc.Elderly.Commit, {
      p_case_id: caseId,
      p_monthly_amount: monthlyAmount,
      p_note: note || null,
    })
  }

  async updateMySponsorship(
    sponsorshipId: string,
    monthlyAmount?: number | null,
    status?: SponsorshipStatus | null
  ): ServiceData<null> {
    return this.callRpc<null>(Rpc.Elderly.UpdateMy, {
      p_sponsorship_id: sponsorshipId,
      p_monthly_amount: monthlyAmount ?? null,
      p_status: status ?? null,
    })
  }

  async getMySponsorships(): ServiceData<MySponsorship[]> {
    return this.callRpc<MySponsorship[]>(Rpc.Elderly.GetMy)
  }

  async reportAllowancePayment(
    dto: ReportAllowancePaymentDto
  ): ServiceData<string> {
    return this.callRpc<string>(Rpc.Elderly.ReportPayment, {
      p_sponsorship_id: dto.sponsorship_id,
      p_billing_month: dto.billing_month,
      p_amount: dto.amount,
      p_method: dto.method || 'bkash',
      p_reference: dto.reference || null,
      p_note: dto.note || null,
    })
  }

  async getMyAllowancePayments(
    sponsorshipId: string
  ): ServiceData<AllowancePayment[]> {
    return this.callRpc<AllowancePayment[]>(Rpc.Elderly.GetMyPayments, {
      p_sponsorship_id: sponsorshipId,
    })
  }
}
