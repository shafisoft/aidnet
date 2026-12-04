import type {
  AllowancePaymentStatus,
  ElderlyCaseStatus,
  ElderlyPaymentDetails,
} from './sponsorship'

export type SupporterKind = 'volunteer' | 'donor'
export type SupporterRegistrationStatus = 'pending' | 'approved' | 'rejected'

export type AssignmentKind =
  | 'verify_elderly_case'
  | 'verify_campaign'
  | 'support_campaign'
  | 'confirm_allowance_delivery'

export type AssignmentStatus =
  'assigned' | 'submitted' | 'completed' | 'dismissed'

export type AssignmentRecommendation =
  'proceed' | 'reject' | 'received' | 'not_received'

export interface MyRegistration {
  id: string
  kind: SupporterKind
  full_name: string
  phone: string
  area: string
  availability: string | null
  interests: string | null
  monthly_capacity: number | null
  zakat_interest: boolean | null
  status: SupporterRegistrationStatus
  review_note: string | null
  created_at: string
}

// target_context jsonb — shape depends on the assignment kind (data
// minimization is decided server-side per kind).
export interface CaseVerifyContext {
  display_name: string
  age: number | null
  gender: string | null
  area: string
  story: string
  photo_url: string | null
  monthly_target: number
  currency: string
  is_zakat_eligible: boolean
  case_status: ElderlyCaseStatus
  full_name: string | null
  phone: string | null
  full_address: string | null
  national_id: string | null
  payment_details: ElderlyPaymentDetails | null
}

export interface CampaignContext {
  title: string
  slug: string
  description: string | null
  goal_amount: number | null
  currency: string
  campaign_status: string
  org_name: string | null
}

export interface DeliveryContext {
  case_display_name: string
  full_name: string | null
  phone: string | null
  full_address: string | null
  area: string
  case_status: ElderlyCaseStatus
  billing_month: string
  amount: number
  currency: string
  payment_status: AllowancePaymentStatus
}

export type AssignmentTargetContext =
  CaseVerifyContext | CampaignContext | DeliveryContext

export interface MyAssignment {
  id: string
  kind: AssignmentKind
  status: AssignmentStatus
  note: string | null
  target_id: string | null
  target_context: AssignmentTargetContext | null
  report_findings: string | null
  report_recommendation: AssignmentRecommendation | null
  report_photo_urls: string | null
  submitted_at: string | null
  completed_at: string | null
  completion_note: string | null
  created_at: string
}

export interface SystemRegistration {
  id: string
  kind: SupporterKind
  full_name: string
  phone: string
  area: string
  availability: string | null
  interests: string | null
  monthly_capacity: number | null
  zakat_interest: boolean | null
  status: SupporterRegistrationStatus
  user_id: string | null
  account_linked: boolean
  account_name: string | null
  account_email: string | null
  reviewer_name: string | null
  review_note: string | null
  reviewed_at: string | null
  created_at: string
}

export interface SystemAssignment {
  id: string
  kind: AssignmentKind
  status: AssignmentStatus
  note: string | null
  volunteer_id: string
  volunteer_name: string
  volunteer_email: string | null
  volunteer_phone: string | null
  volunteer_area: string | null
  target_id: string | null
  target_status: string | null
  target_context: AssignmentTargetContext | null
  report_findings: string | null
  report_recommendation: AssignmentRecommendation | null
  report_photo_urls: string | null
  submitted_at: string | null
  completed_at: string | null
  completion_note: string | null
  assigned_by_name: string | null
  created_at: string
  updated_at: string
}

export interface SubmitSupporterRegistrationDto {
  kind: SupporterKind
  full_name: string
  phone: string
  area: string
  availability?: string | null
  interests?: string | null
  monthly_capacity?: number | null
  zakat_interest?: boolean | null
  turnstile_token?: string | null
}

export interface SubmitAssignmentReportDto {
  assignment_id: string
  findings: string
  recommendation?: AssignmentRecommendation | null
  photo_urls?: string | null
}

export interface CreateAssignmentDto {
  registration_id: string
  kind: AssignmentKind
  target_id: string
  note?: string | null
}
