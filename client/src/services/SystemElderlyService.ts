import { SystemElderlyRepository } from '@/repositories/SystemElderlyRepository'
import type {
  AllowancePaymentStatus,
  ElderlyCaseStatus,
  SaveElderlyCaseDto,
  ServiceData,
  SystemAllowancePayment,
  SystemElderlyCase,
} from '@/types'

export class SystemElderlyService {
  constructor(
    private systemElderlyRepo: SystemElderlyRepository = new SystemElderlyRepository()
  ) {}

  async listCases(
    status?: ElderlyCaseStatus | null
  ): ServiceData<SystemElderlyCase[]> {
    const res = await this.systemElderlyRepo.listCases(status)
    return { data: res.data ?? [], error: res.error }
  }

  async saveCase(dto: SaveElderlyCaseDto): ServiceData<string> {
    return this.systemElderlyRepo.saveCase(dto)
  }

  async reviewCase(
    caseId: string,
    approve: boolean,
    note?: string
  ): ServiceData<null> {
    return this.systemElderlyRepo.reviewCase(caseId, approve, note)
  }

  async endSponsorship(
    sponsorshipId: string,
    note?: string
  ): ServiceData<null> {
    return this.systemElderlyRepo.endSponsorship(sponsorshipId, note)
  }

  async listPayments(
    status?: AllowancePaymentStatus | null,
    billingMonth?: string | null
  ): ServiceData<SystemAllowancePayment[]> {
    const res = await this.systemElderlyRepo.listPayments(status, billingMonth)
    return { data: res.data ?? [], error: res.error }
  }

  async reviewPayment(
    paymentId: string,
    approve: boolean,
    note?: string
  ): ServiceData<null> {
    return this.systemElderlyRepo.reviewPayment(paymentId, approve, note)
  }
}

export const systemElderlyService = new SystemElderlyService()
