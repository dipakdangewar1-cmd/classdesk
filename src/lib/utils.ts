import type { FeePlanMonths, FeePlanPricing, StudentLiveStatus } from '../types';

export function todayISO(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  const local = new Date(now.getTime() - offset * 60000);
  return local.toISOString().slice(0, 10);
}

export function addMonthsISO(dateISO: string, months: number): string {
  const [y, m, d] = dateISO.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1 + months, d || 1);
  const offset = dt.getTimezoneOffset();
  const local = new Date(dt.getTime() - offset * 60000);
  return local.toISOString().slice(0, 10);
}

export function addDaysISO(dateISO: string, days: number): string {
  const [y, m, d] = dateISO.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, (d || 1) + days);
  const offset = dt.getTimezoneOffset();
  const local = new Date(dt.getTime() - offset * 60000);
  return local.toISOString().slice(0, 10);
}

export function daysRemaining(expiryDateISO: string): number {
  const today = todayISO();
  const [ty, tm, td] = today.split('-').map(Number);
  const [ey, em, ed] = expiryDateISO.slice(0, 10).split('-').map(Number);
  const t = new Date(ty, tm - 1, td).getTime();
  const e = new Date(ey, em - 1, ed).getTime();
  return Math.round((e - t) / 86400000);
}

export function getStudentStatus(expiryDateISO: string, initialFeeStatus?: 'paid' | 'due'): StudentLiveStatus {
  const diff = daysRemaining(expiryDateISO);
  if (initialFeeStatus === 'due' && diff <= 0) {
    return diff === 0 ? 'due_today' : 'expired';
  }
  if (diff < 0) return 'expired';
  if (diff === 0) return 'due_today';
  return 'active';
}

export function normalizeIndianPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length > 10) {
    return digits.slice(-10);
  }
  return digits;
}

export function formatPhoneDisplay(phone: string): string {
  const ten = normalizeIndianPhone(phone);
  if (ten.length !== 10) return phone;
  return `${ten.slice(0, 5)} ${ten.slice(5)}`;
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number.isFinite(amount) ? amount : 0);
}

export function formatDateIN(dateISO: string): string {
  if (!dateISO) return '—';
  const clean = dateISO.slice(0, 10);
  const [y, m, d] = clean.split('-').map(Number);
  if (!y || !m || !d) return dateISO;
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(y, m - 1, d));
}

export function formatMonthShort(yearMonth: string): string {
  const [y, m] = yearMonth.split('-').map(Number);
  return new Intl.DateTimeFormat('en-IN', {
    month: 'short',
    year: '2-digit',
  }).format(new Date(y, (m || 1) - 1, 1));
}

export function getFeeAmountForPlan(pricing: FeePlanPricing, months: FeePlanMonths): number {
  if (months === 3) return pricing.months_3;
  if (months === 6) return pricing.months_6;
  return pricing.months_1;
}

export function getPlanLabel(months: FeePlanMonths): string {
  if (months === 3) return '3 Months';
  if (months === 6) return '6 Months';
  return '1 Month';
}

export function generateInstituteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export function generateReceiptNo(): string {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const rand = String(Math.floor(10 + Math.random() * 90));
  return `CD-${yy}${mm}${rand}`;
}

export function buildFeeReminderWhatsAppUrl(params: {
  studentPhone: string;
  studentName: string;
  instituteName: string;
  planMonths: FeePlanMonths;
  dueDate: string;
  amount: number;
}): string {
  const phone = normalizeIndianPhone(params.studentPhone);
  const message =
    `Namaste ${params.studentName},\n\n` +
    `This is a gentle fee reminder from *${params.instituteName}*.\n` +
    `• Plan: ${getPlanLabel(params.planMonths)}\n` +
    `• Amount Due: ${formatINR(params.amount)}\n` +
    `• Due Date: ${formatDateIN(params.dueDate)}\n\n` +
    `Please pay at the reception desk or via UPI to continue uninterrupted classes. Thank you!`;
  return `https://wa.me/91${phone}?text=${encodeURIComponent(message)}`;
}

export function buildReceiptWhatsAppUrl(params: {
  studentPhone: string;
  studentName: string;
  instituteName: string;
  receiptNo: string;
  planMonths: FeePlanMonths;
  amount: number;
  mode: string;
  validTill: string;
}): string {
  const phone = normalizeIndianPhone(params.studentPhone);
  const message =
    `*FEE RECEIPT — ${params.instituteName}*\n` +
    `Receipt No: ${params.receiptNo}\n` +
    `Student: ${params.studentName}\n` +
    `Plan: ${getPlanLabel(params.planMonths)}\n` +
    `Amount Paid: ${formatINR(params.amount)} (${params.mode})\n` +
    `Valid Till: ${formatDateIN(params.validTill)}\n\n` +
    `Thank you for your timely payment!`;
  return `https://wa.me/91${phone}?text=${encodeURIComponent(message)}`;
}

export function buildStudentRenewalWhatsAppUrl(params: {
  ownerPhone: string;
  instituteName: string;
  instituteCode: string;
  studentName: string;
  studentPhone: string;
  planMonths: FeePlanMonths;
  amount: number;
  expiryDate: string;
}): string {
  const phone = normalizeIndianPhone(params.ownerPhone);
  const message =
    `Namaste ${params.instituteName},\n` +
    `I would like to renew my coaching fee plan.\n\n` +
    `• Student: ${params.studentName} (${params.studentPhone})\n` +
    `• Institute Code: ${params.instituteCode}\n` +
    `• Plan: ${getPlanLabel(params.planMonths)} (${formatINR(params.amount)})\n` +
    `• Current Expiry: ${formatDateIN(params.expiryDate)}\n\n` +
    `Please share the UPI details for payment.`;
  return `https://wa.me/91${phone}?text=${encodeURIComponent(message)}`;
}

export function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

export function getTodayDayShort(): 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun' {
  const days: Array<'Sun' | 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat'> = [
    'Sun',
    'Mon',
    'Tue',
    'Wed',
    'Thu',
    'Fri',
    'Sat',
  ];
  return days[new Date().getDay()];
}

export function makeId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function getMonthKeysLast6(): string[] {
  const keys: string[] = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const dt = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    keys.push(`${y}-${m}`);
  }
  return keys;
}
