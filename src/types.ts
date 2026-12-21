export type PlanTier = 'basic' | 'pro';
export type InstituteStatus = 'trial' | 'active' | 'inactive';
export type FeePlanMonths = 1 | 3 | 6;
export type FeePaymentStatus = 'paid' | 'due';
export type PaymentMode = 'Cash' | 'UPI' | 'Card';
export type PaymentRequestStatus = 'pending' | 'approved' | 'rejected';
export type StudentLiveStatus = 'active' | 'due_today' | 'expired';
export type UserRole = 'owner' | 'student' | 'super_admin';

export interface FeePlanPricing {
  months_1: number;
  months_3: number;
  months_6: number;
}

export interface Institute {
  id: string;
  owner_user_id: string | null;
  owner_name: string;
  owner_email: string;
  name: string;
  city: string;
  phone: string;
  institute_code: string;
  plan: PlanTier;
  status: InstituteStatus;
  trial_ends_at: string;
  fee_plans: FeePlanPricing;
  created_at: string;
}

export interface Teacher {
  id: string;
  institute_id: string;
  name: string;
  subject: string;
  phone: string;
  is_demo?: boolean;
  created_at: string;
}

export interface DayScheduleSlot {
  day: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';
  time: string;
  subject: string;
  room?: string;
}

export interface BatchSchedule {
  id: string;
  institute_id: string;
  title: string;
  description: string;
  slots: DayScheduleSlot[];
  is_demo?: boolean;
  created_at: string;
}

export interface Student {
  id: string;
  institute_id: string;
  name: string;
  phone: string;
  photo_url: string | null;
  plan_months: FeePlanMonths;
  fee_amount: number;
  start_date: string;
  expiry_date: string;
  teacher_id: string | null;
  batch_schedule_id: string | null;
  initial_fee_status: FeePaymentStatus;
  is_demo?: boolean;
  created_at: string;
}

export interface Payment {
  id: string;
  institute_id: string;
  student_id: string;
  student_name: string;
  receipt_no: string;
  plan_months: FeePlanMonths;
  amount: number;
  mode: PaymentMode;
  valid_till: string;
  paid_at: string;
  is_demo?: boolean;
}

export interface Attendance {
  id: string;
  institute_id: string;
  student_id: string;
  date: string; // YYYY-MM-DD
  checked_in_at: string;
  is_demo?: boolean;
}

export interface PaymentRequest {
  id: string;
  institute_id: string;
  institute_name: string;
  institute_code: string;
  plan: PlanTier;
  amount: number;
  note: string;
  status: PaymentRequestStatus;
  created_at: string;
  resolved_at: string | null;
}

export interface PlatformSettings {
  id: number;
  razorpay_payment_link_basic: string;
  razorpay_payment_link_pro: string;
  razorpay_payment_link: string;
  support_phone: string;
  updated_at: string;
}

export interface AuthSession {
  role: UserRole;
  email?: string;
  instituteId?: string;
  studentId?: string;
  instituteCode?: string;
  studentPhone?: string;
}

export type AppView =
  | 'setup'
  | 'landing'
  | 'auth'
  | 'owner'
  | 'kiosk'
  | 'student'
  | 'admin';

export type DataSourceMode = 'supabase' | 'preview';

export interface TableCheckResult {
  connected: boolean;
  configured: boolean;
  missingTables: string[];
  existingTables: string[];
  errorMessage: string | null;
}

export interface StudentPortalBundle {
  institute: Institute;
  student: Student;
  teacher: Teacher | null;
  batchSchedule: BatchSchedule | null;
  payments: Payment[];
  attendance: Attendance[];
}

export interface CheckInResult {
  found: boolean;
  status?: StudentLiveStatus;
  student?: Student;
  daysLeft?: number;
  alreadyCheckedIn?: boolean;
  checkedInAt?: string;
  instituteName?: string;
}
