import { ElderlyRepository } from '@/repositories/ElderlyRepository'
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

export class ElderlyService {
  constructor(
    private elderlyRepo: ElderlyRepository = new ElderlyRepository()
  ) {}

  async getPublicCases(
    limit = 24,
    offset = 0,
    zakatOnly = false
  ): ServiceData<PublicElderlyCaseSummary[]> {
    const res = await this.elderlyRepo.getPublicCases(limit, offset, zakatOnly)
    return { data: res.data ?? [], error: res.error }
  }

  async getPublicCase(caseId: string): ServiceData<PublicElderlyCaseDetail> {
    const res = await this.elderlyRepo.getPublicCase(caseId)
    if (res.error) return { data: null, error: res.error }
    return { data: res.data?.[0] ?? null, error: null }
  }

  async submitCaseRequest(
    dto: SubmitElderlyCaseRequestDto
  ): ServiceData<string> {
    return this.elderlyRepo.submitCaseRequest(dto)
  }

  async getMyCaseRequests(): ServiceData<MyElderlyCaseRequest[]> {
    const res = await this.elderlyRepo.getMyCaseRequests()
    return { data: res.data ?? [], error: res.error }
  }

  async commitSponsorship(
    caseId: string,
    monthlyAmount: number,
    note?: string
  ): ServiceData<string> {
    return this.elderlyRepo.commitSponsorship(caseId, monthlyAmount, note)
  }

  async updateMySponsorship(
    sponsorshipId: string,
    monthlyAmount?: number | null,
    status?: SponsorshipStatus | null
  ): ServiceData<null> {
    return this.elderlyRepo.updateMySponsorship(
      sponsorshipId,
      monthlyAmount,
      status
    )
  }

  async getMySponsorships(): ServiceData<MySponsorship[]> {
    const res = await this.elderlyRepo.getMySponsorships()
    return { data: res.data ?? [], error: res.error }
  }

  async reportAllowancePayment(
    dto: ReportAllowancePaymentDto
  ): ServiceData<string> {
    return this.elderlyRepo.reportAllowancePayment(dto)
  }

  async getMyAllowancePayments(
    sponsorshipId: string
  ): ServiceData<AllowancePayment[]> {
    const res = await this.elderlyRepo.getMyAllowancePayments(sponsorshipId)
    return { data: res.data ?? [], error: res.error }
  }
}

export const elderlyService = new ElderlyService()
