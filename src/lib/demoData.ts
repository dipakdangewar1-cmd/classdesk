import type {
  Attendance,
  BatchSchedule,
  FeePlanMonths,
  Institute,
  Payment,
  PaymentMode,
  PaymentRequest,
  PlatformSettings,
  Student,
  Teacher,
} from '../types';
import {
  DEFAULT_FEE_PLANS,
  GENERATED_ASSETS,
  createDefaultBatchSchedules,
} from './constants';
import { addDaysISO, addMonthsISO, makeId, todayISO } from './utils';

export function buildDemoRecordsForInstitute(
  institute: Institute,
  existingSchedules: BatchSchedule[]
): {
  teachers: Teacher[];
  students: Student[];
  payments: Payment[];
  attendance: Attendance[];
} {
  const nowISO = new Date().toISOString();
  const today = todayISO();

  const teachers: Teacher[] = [
    {
      id: makeId('tch'),
      institute_id: institute.id,
      name: 'Prof. Arvind Joshi',
      subject: 'Mathematics & Physics',
      phone: '9822011223',
      is_demo: true,
      created_at: nowISO,
    },
    {
      id: makeId('tch'),
      institute_id: institute.id,
      name: 'Dr. Kavita Sharma',
      subject: 'Chemistry & Biology',
      phone: '9822044556',
      is_demo: true,
      created_at: nowISO,
    },
  ];

  const schedIds = existingSchedules.length > 0
    ? existingSchedules.map((s) => s.id)
    : createDefaultBatchSchedules(institute.id).map((s) => s.id);

  // 15 realistic Indian students spanning Active, Expiring Soon, Due Today, and Expired
  const seedStudents: Array<{
    name: string;
    phone: string;
    plan: FeePlanMonths;
    offsetDays: number;
    photo?: string | null;
    teacherIdx: number;
    schedIdx: number;
  }> = [
    { name: 'Aarav Kulkarni', phone: '9823010101', plan: 3, offsetDays: 42, photo: GENERATED_ASSETS.studentSample, teacherIdx: 0, schedIdx: 1 },
    { name: 'Diya Patel', phone: '9823010102', plan: 1, offsetDays: 24, teacherIdx: 1, schedIdx: 0 },
    { name: 'Rohan Deshmukh', phone: '9823010103', plan: 6, offsetDays: 118, teacherIdx: 0, schedIdx: 1 },
    { name: 'Anvi Verma', phone: '9823010104', plan: 3, offsetDays: 3, teacherIdx: 1, schedIdx: 0 },
    { name: 'Siddharth Nair', phone: '9823010105', plan: 1, offsetDays: 0, teacherIdx: 0, schedIdx: 1 },
    { name: 'Meera Iyer', phone: '9823010106', plan: 1, offsetDays: -4, teacherIdx: 1, schedIdx: 2 },
    { name: 'Kabir Mehta', phone: '9823010107', plan: 3, offsetDays: 5, teacherIdx: 0, schedIdx: 0 },
    { name: 'Priya Singh', phone: '9823010108', plan: 6, offsetDays: 76, teacherIdx: 1, schedIdx: 1 },
    { name: 'Aditya Rao', phone: '9823010109', plan: 1, offsetDays: -2, teacherIdx: 0, schedIdx: 0 },
    { name: 'Neha Gupta', phone: '9823010110', plan: 3, offsetDays: 2, teacherIdx: 1, schedIdx: 2 },
    { name: 'Vihaan Joshi', phone: '9823010111', plan: 1, offsetDays: 16, teacherIdx: 0, schedIdx: 0 },
    { name: 'Tanvi Bansal', phone: '9823010112', plan: 3, offsetDays: 6, teacherIdx: 1, schedIdx: 1 },
    { name: 'Omkar Pawar', phone: '9823010113', plan: 1, offsetDays: 0, teacherIdx: 0, schedIdx: 2 },
    { name: 'Saanvi Chavan', phone: '9823010114', plan: 1, offsetDays: -7, teacherIdx: 1, schedIdx: 0 },
    { name: 'Arjun Malhotra', phone: '9823010115', plan: 6, offsetDays: 94, teacherIdx: 0, schedIdx: 1 },
  ];

  const pricing = institute.fee_plans || DEFAULT_FEE_PLANS;
  const students: Student[] = seedStudents.map((s) => {
    const expiryDate = addDaysISO(today, s.offsetDays);
    const startDate = addMonthsISO(expiryDate, -s.plan);
    const feeAmount =
      s.plan === 6 ? pricing.months_6 : s.plan === 3 ? pricing.months_3 : pricing.months_1;
    return {
      id: makeId('stu'),
      institute_id: institute.id,
      name: s.name,
      phone: s.phone,
      photo_url: s.photo || null,
      plan_months: s.plan,
      fee_amount: feeAmount,
      start_date: startDate,
      expiry_date: expiryDate,
      teacher_id: teachers[s.teacherIdx % teachers.length].id,
      batch_schedule_id: schedIds[s.schedIdx % schedIds.length],
      initial_fee_status: s.offsetDays <= 0 ? 'due' : 'paid',
      is_demo: true,
      created_at: nowISO,
    };
  });

  // 6 months of realistic payment history across UPI, Cash, and Card
  const modes: PaymentMode[] = ['UPI', 'UPI', 'Cash', 'UPI', 'Card', 'Cash'];
  const payments: Payment[] = [];
  const now = new Date();
  let seq = 10;

  for (let mOffset = 5; mOffset >= 0; mOffset--) {
    const monthDate = new Date(now.getFullYear(), now.getMonth() - mOffset, 1);
    const y = monthDate.getFullYear();
    const m = monthDate.getMonth();
    const count = 4 + ((5 - mOffset) % 3); // 4-6 payments per month
    for (let i = 0; i < count; i++) {
      const student = students[(mOffset * 3 + i * 2) % students.length];
      const day = Math.min(26, 4 + i * 4);
      const paidDate = new Date(y, m, day, 11, 15 + i * 7);
      const yy = String(y).slice(-2);
      const mm = String(m + 1).padStart(2, '0');
      seq += 1;
      const mode = modes[(mOffset + i) % modes.length];
      const planMonths: FeePlanMonths = i % 4 === 0 ? 3 : i % 5 === 0 ? 6 : 1;
      const amount =
        planMonths === 6
          ? pricing.months_6
          : planMonths === 3
            ? pricing.months_3
            : pricing.months_1;
      const paidISO = paidDate.toISOString().slice(0, 10);
      payments.push({
        id: makeId('pay'),
        institute_id: institute.id,
        student_id: student.id,
        student_name: student.name,
        receipt_no: `CD-${yy}${mm}${String(seq).padStart(2, '0')}`,
        plan_months: planMonths,
        amount,
        mode,
        valid_till: addMonthsISO(paidISO, planMonths),
        paid_at: paidDate.toISOString(),
        is_demo: true,
      });
    }
  }

  // Recent attendance entries for current month so Student Pass Calendar looks alive
  const attendance: Attendance[] = [];
  const dayOfMonth = now.getDate();
  for (let sIdx = 0; sIdx < students.length; sIdx++) {
    const student = students[sIdx];
    for (let d = 1; d <= dayOfMonth; d++) {
      const dt = new Date(now.getFullYear(), now.getMonth(), d);
      if (dt.getDay() === 0) continue; // skip Sundays
      // Deterministic realistic attendance pattern (~78% present)
      if ((d + sIdx * 2) % 5 === 0) continue;
      if (d === dayOfMonth && sIdx % 3 === 0) continue;
      const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      attendance.push({
        id: makeId('att'),
        institute_id: institute.id,
        student_id: student.id,
        date: dateStr,
        checked_in_at: new Date(now.getFullYear(), now.getMonth(), d, 16, (sIdx * 3) % 45).toISOString(),
        is_demo: true,
      });
    }
  }

  return { teachers, students, payments, attendance };
}

export interface PreviewSeedDatabase {
  institutes: Institute[];
  teachers: Teacher[];
  batch_schedules: BatchSchedule[];
  students: Student[];
  payments: Payment[];
  attendance: Attendance[];
  payment_requests: PaymentRequest[];
  platform_settings: PlatformSettings;
}

export function createInitialPreviewDatabase(): PreviewSeedDatabase {
  const now = new Date();
  const primaryInst: Institute = {
    id: 'inst-apex-001',
    owner_user_id: 'owner-apex-001',
    owner_name: 'Rajesh Deshmukh',
    owner_email: 'owner@classdesk.in',
    name: 'Apex Science Academy',
    city: 'Pune',
    phone: '9823001122',
    institute_code: 'APX9K2',
    plan: 'pro',
    status: 'active',
    trial_ends_at: addDaysISO(todayISO(), 14),
    fee_plans: { ...DEFAULT_FEE_PLANS },
    created_at: new Date(now.getFullYear(), now.getMonth() - 5, 10).toISOString(),
  };

  const secondaryInst: Institute = {
    id: 'inst-meridian-002',
    owner_user_id: 'owner-meridian-002',
    owner_name: 'Ananya Nair',
    owner_email: 'ananya@meridianclasses.in',
    name: 'Meridian Tuition Centre',
    city: 'Bengaluru',
    phone: '9900112233',
    institute_code: 'MRD4T7',
    plan: 'basic',
    status: 'trial',
    trial_ends_at: addDaysISO(todayISO(), 9),
    fee_plans: { months_1: 1800, months_3: 5000, months_6: 9500 },
    created_at: new Date(now.getFullYear(), now.getMonth(), 2).toISOString(),
  };

  const tertiaryInst: Institute = {
    id: 'inst-vidya-003',
    owner_user_id: 'owner-vidya-003',
    owner_name: 'Prof. Vivek Kulkarni',
    owner_email: 'vivek@vidyapath.in',
    name: 'VidyaPath Foundation',
    city: 'Nagpur',
    phone: '9422019988',
    institute_code: 'VDP7M1',
    plan: 'basic',
    status: 'active',
    trial_ends_at: addDaysISO(todayISO(), 3),
    fee_plans: { months_1: 1200, months_3: 3300, months_6: 6200 },
    created_at: new Date(now.getFullYear(), now.getMonth() - 2, 14).toISOString(),
  };

  const schedules = createDefaultBatchSchedules(primaryInst.id);
  const demo = buildDemoRecordsForInstitute(primaryInst, schedules);

  return {
    institutes: [primaryInst, secondaryInst, tertiaryInst],
    teachers: demo.teachers,
    batch_schedules: [
      ...schedules,
      ...createDefaultBatchSchedules(secondaryInst.id),
      ...createDefaultBatchSchedules(tertiaryInst.id),
    ],
    students: demo.students,
    payments: demo.payments,
    attendance: demo.attendance,
    payment_requests: [
      {
        id: 'preq-001',
        institute_id: secondaryInst.id,
        institute_name: secondaryInst.name,
        institute_code: secondaryInst.institute_code,
        plan: 'basic',
        amount: 499,
        note: 'Paid via PhonePe UPI ref #435281992014',
        status: 'pending',
        created_at: new Date(now.getTime() - 3600000 * 4).toISOString(),
        resolved_at: null,
      },
    ],
    platform_settings: {
      id: 1,
      razorpay_payment_link: 'https://rzp.io/l/classdesk-plan',
      razorpay_payment_link_basic: 'https://rzp.io/l/classdesk-basic-499',
      razorpay_payment_link_pro: 'https://rzp.io/l/classdesk-pro-999',
      support_phone: '9823001122',
      updated_at: now.toISOString(),
    },
  };
}
