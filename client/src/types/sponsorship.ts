export type ElderlyCaseStatus =
  | 'pending_review'
  | 'active'
  | 'fully_sponsored'
  | 'paused'
  | 'rejected'
  | 'closed'

export type ElderlyGender = 'male' | 'female' | 'other'
export type SponsorshipStatus = 'active' | 'paused' | 'ended'
export type AllowancePaymentStatus = 'pending' | 'confirmed' | 'rejected'

export interface ElderlyPaymentDetails {
  bkash?: string | null
  nagad?: string | null
  rocket?: string | null
  bank_name?: string | null
  bank_account_number?: string | null
  bank_account_name?: string | null
  instructions?: string | null
}

export interface PublicElderlyCaseSummary {
  id: string
  display_name: string
  age: number | null
  gender: ElderlyGender | null
  area: string
  story: string
  photo_url: string | null
  monthly_target: number
  committed_amount: number
  currency: string
  is_zakat_eligible: boolean
  status: ElderlyCaseStatus
  sponsor_count: number
  created_at: string
}

export interface PublicElderlyCaseDetail extends PublicElderlyCaseSummary {
  can_view_private: boolean
  full_name: string | null
  phone: string | null
  full_address: string | null
  payment_details: ElderlyPaymentDetails | null
  my_sponsorship_id: string | null
  my_monthly_amount: number | null
  my_sponsorship_status: SponsorshipStatus | null
}

export interface MyElderlyCaseRequest {
  id: string
  display_name: string
  age: number | null
  gender: ElderlyGender | null
  area: string
  story: string
  monthly_target: number
  currency: string
  status: ElderlyCaseStatus
  review_note: string | null
  created_at: string
}

export interface MySponsorship {
  id: string
  case_id: string
  display_name: string
  area: string
  monthly_target: number
  committed_amount: number
  case_status: ElderlyCaseStatus
  monthly_amount: number
  currency: string
  status: SponsorshipStatus
  note: string | null
  started_at: string
  ended_at: string | null
  full_name: string | null
  phone: string | null
  full_address: string | null
  payment_details: ElderlyPaymentDetails | null
  current_month_status: AllowancePaymentStatus | null
}

export interface AllowancePayment {
  id: string
  sponsorship_id: string
  billing_month: string
  amount: number
  currency: string
  method: string
  reference: string | null
  note: string | null
  status: AllowancePaymentStatus
  review_note: string | null
  created_at: string
}

export interface SystemElderlySponsorInfo {
  sponsorship_id: string
  donor_id: string
  donor_name: string
  donor_email: string
  monthly_amount: number
  status: SponsorshipStatus
  started_at: string
  current_month_status: AllowancePaymentStatus | null
}

export interface SystemElderlyCase {
  id: string
  display_name: string
  full_name: string | null
  age: number | null
  gender: ElderlyGender | null
  area: string
  full_address: string | null
  phone: string | null
  national_id: string | null
  story: string
  photo_url: string | null
  monthly_target: number
  committed_amount: number
  currency: string
  is_zakat_eligible: boolean
  status: ElderlyCaseStatus
  payment_details: ElderlyPaymentDetails | null
  admin_notes: string | null
  submitted_by: string | null
  submitter_name: string | null
  review_note: string | null
  sponsors: SystemElderlySponsorInfo[]
  created_at: string
}

export interface SystemAllowancePayment {
  id: string
  sponsorship_id: string
  case_id: string
  case_display_name: string
  donor_id: string
  donor_name: string
  donor_email: string
  billing_month: string
  amount: number
  currency: string
  method: string
  reference: string | null
  note: string | null
  status: AllowancePaymentStatus
  review_note: string | null
  reviewed_at: string | null
  created_at: string
}

export interface SubmitElderlyCaseRequestDto {
  display_name: string
  age?: number | null
  gender?: ElderlyGender | null
  area: string
  story: string
  phone?: string | null
  monthly_target?: number
}

export interface SaveElderlyCaseDto {
  id?: string | null
  display_name?: string | null
  full_name?: string | null
  age?: number | null
  gender?: ElderlyGender | null
  area?: string | null
  full_address?: string | null
  phone?: string | null
  national_id?: string | null
  story?: string | null
  photo_url?: string | null
  monthly_target?: number | null
  payment_details?: ElderlyPaymentDetails | null
  admin_notes?: string | null
  status?: ElderlyCaseStatus | null
  is_zakat_eligible?: boolean | null
}

export interface ReportAllowancePaymentDto {
  sponsorship_id: string
  billing_month: string // YYYY-MM-01
  amount: number
  method?: string
  reference?: string | null
  note?: string | null
}
