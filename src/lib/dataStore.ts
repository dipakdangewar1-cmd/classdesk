import type {
  Attendance,
  BatchSchedule,
  CheckInResult,
  DataSourceMode,
  FeePlanMonths,
  FeePlanPricing,
  Institute,
  InstituteStatus,
  Payment,
  PaymentMode,
  PaymentRequest,
  PlanTier,
  PlatformSettings,
  Student,
  StudentPortalBundle,
  Teacher,
} from '../types';
import {
  DEFAULT_FEE_PLANS,
  PLAN_PRICES_INR,
  STORAGE_BUCKET,
  SUPER_ADMIN_EMAIL,
  createDefaultBatchSchedules,
} from './constants';
import { buildDemoRecordsForInstitute, createInitialPreviewDatabase, type PreviewSeedDatabase } from './demoData';
import { getSupabaseClient } from './supabase';
import {
  addDaysISO,
  addMonthsISO,
  daysRemaining,
  generateInstituteCode,
  generateReceiptNo,
  getStudentStatus,
  makeId,
  normalizeIndianPhone,
  todayISO,
} from './utils';

const PREVIEW_DB_KEY = 'classdesk_preview_db_v1';

function loadPreviewDb(): PreviewSeedDatabase {
  try {
    const raw = localStorage.getItem(PREVIEW_DB_KEY);
    if (raw) {
      return JSON.parse(raw) as PreviewSeedDatabase;
    }
  } catch {
    // ignore corrupt storage
  }
  const initial = createInitialPreviewDatabase();
  savePreviewDb(initial);
  return initial;
}

function savePreviewDb(db: PreviewSeedDatabase): void {
  try {
    localStorage.setItem(PREVIEW_DB_KEY, JSON.stringify(db));
  } catch {
    // ignore quota issues
  }
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read photo file.'));
    reader.readAsDataURL(file);
  });
}

// ============================================================================
// AUTHENTICATION
// ============================================================================

export async function signUpOwner(
  mode: DataSourceMode,
  input: {
    ownerName: string;
    instituteName: string;
    city: string;
    phone: string;
    email: string;
    password: string;
    plan: PlanTier;
  }
): Promise<Institute> {
  const email = input.email.trim().toLowerCase();
  const phone = normalizeIndianPhone(input.phone);
  if (phone.length !== 10) {
    throw new Error('Please enter a valid 10-digit phone number.');
  }
  const code = generateInstituteCode();
  const trialEndsAt = addDaysISO(todayISO(), 14);

  if (mode === 'preview') {
    const db = loadPreviewDb();
    if (db.institutes.some((i) => i.owner_email.toLowerCase() === email)) {
      throw new Error('An institute with this email already exists.');
    }
    const inst: Institute = {
      id: makeId('inst'),
      owner_user_id: makeId('usr'),
      owner_name: input.ownerName.trim(),
      owner_email: email,
      name: input.instituteName.trim(),
      city: input.city.trim(),
      phone,
      institute_code: code,
      plan: input.plan,
      status: 'trial',
      trial_ends_at: trialEndsAt,
      fee_plans: { ...DEFAULT_FEE_PLANS },
      created_at: new Date().toISOString(),
    };
    const defaultSchedules = createDefaultBatchSchedules(inst.id);
    db.institutes.unshift(inst);
    db.batch_schedules.push(...defaultSchedules);
    savePreviewDb(db);
    return inst;
  }

  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured yet.');

  const { data: authData, error: authErr } = await supabase.auth.signUp({
    email,
    password: input.password,
    options: {
      data: {
        owner_name: input.ownerName.trim(),
        institute_name: input.instituteName.trim(),
      },
    },
  });
  if (authErr) throw new Error(authErr.message);
  const userId = authData.user?.id;
  if (!userId) {
    throw new Error('Account created. Please check your email to confirm and then sign in.');
  }

  const { data: instData, error: instErr } = await supabase
    .from('institutes')
    .insert({
      owner_user_id: userId,
      owner_name: input.ownerName.trim(),
      owner_email: email,
      name: input.instituteName.trim(),
      city: input.city.trim(),
      phone,
      institute_code: code,
      plan: input.plan,
      status: 'trial',
      trial_ends_at: new Date(Date.now() + 14 * 86400000).toISOString(),
      fee_plans: DEFAULT_FEE_PLANS,
    })
    .select()
    .single();

  if (instErr) throw new Error(instErr.message);
  const created = instData as Institute;

  // Seed 3 editable default weekly schedules
  const defaultSchedules = createDefaultBatchSchedules(created.id).map((s) => ({
    institute_id: created.id,
    title: s.title,
    description: s.description,
    slots: s.slots,
    is_demo: false,
  }));
  await supabase.from('batch_schedules').insert(defaultSchedules);

  return created;
}

export async function signInOwnerOrAdmin(
  mode: DataSourceMode,
  emailRaw: string,
  password: string
): Promise<{ isSuperAdmin: boolean; email: string; institute?: Institute }> {
  const email = emailRaw.trim().toLowerCase();
  if (!email) throw new Error('Please enter your email address.');

  if (mode === 'preview') {
    if (email === SUPER_ADMIN_EMAIL) {
      return { isSuperAdmin: true, email };
    }
    const db = loadPreviewDb();
    const inst = db.institutes.find((i) => i.owner_email.toLowerCase() === email);
    if (!inst) {
      throw new Error('No preview account found for that email. Try owner@classdesk.in or sign up.');
    }
    return { isSuperAdmin: false, email, institute: inst };
  }

  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured yet.');

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  if (error) throw new Error(error.message);

  const authedEmail = (data.user?.email || email).toLowerCase();
  if (authedEmail === SUPER_ADMIN_EMAIL) {
    return { isSuperAdmin: true, email: authedEmail };
  }

  const { data: inst, error: instErr } = await supabase
    .from('institutes')
    .select('*')
    .eq('owner_user_id', data.user.id)
    .maybeSingle();

  if (instErr) throw new Error(instErr.message);
  if (!inst) {
    throw new Error('Your login succeeded, but no institute profile is linked yet. Please sign up first.');
  }

  return { isSuperAdmin: false, email: authedEmail, institute: inst as Institute };
}

export async function signOutAuth(mode: DataSourceMode): Promise<void> {
  if (mode === 'preview') return;
  const supabase = getSupabaseClient();
  if (supabase) {
    await supabase.auth.signOut();
  }
}

export async function studentLoginLookup(
  mode: DataSourceMode,
  instituteCodeRaw: string,
  phoneRaw: string
): Promise<StudentPortalBundle> {
  const code = instituteCodeRaw.trim().toUpperCase();
  const phone = normalizeIndianPhone(phoneRaw);

  if (!code || code.length < 4) {
    throw new Error('Please enter your 6-character institute code.');
  }
  if (phone.length !== 10) {
    throw new Error('Please enter your registered 10-digit mobile number.');
  }

  if (mode === 'preview') {
    const db = loadPreviewDb();
    const inst = db.institutes.find((i) => i.institute_code.toUpperCase() === code);
    if (!inst) {
      throw new Error(`No institute found with code "${code}".`);
    }
    const student = db.students.find(
      (s) => s.institute_id === inst.id && normalizeIndianPhone(s.phone) === phone
    );
    if (!student) {
      throw new Error('No student found with this mobile number at that institute.');
    }
    return {
      institute: inst,
      student,
      teacher: db.teachers.find((t) => t.id === student.teacher_id) || null,
      batchSchedule: db.batch_schedules.find((b) => b.id === student.batch_schedule_id) || null,
      payments: db.payments
        .filter((p) => p.student_id === student.id)
        .sort((a, b) => b.paid_at.localeCompare(a.paid_at)),
      attendance: db.attendance
        .filter((a) => a.student_id === student.id)
        .sort((a, b) => b.date.localeCompare(a.date)),
    };
  }

  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured yet.');

  const { data, error } = await supabase.rpc('student_portal_lookup', {
    p_institute_code: code,
    p_phone: phone,
  });

  if (error) throw new Error(error.message);
  if (!data) {
    throw new Error('Invalid institute code or unregistered mobile number.');
  }

  return data as StudentPortalBundle;
}

// ============================================================================
// OWNER DATA LOADING
// ============================================================================

export interface OwnerWorkspaceData {
  institute: Institute;
  students: Student[];
  payments: Payment[];
  attendance: Attendance[];
  teachers: Teacher[];
  batchSchedules: BatchSchedule[];
  paymentRequests: PaymentRequest[];
  platformSettings: PlatformSettings;
}

export async function loadOwnerWorkspace(
  mode: DataSourceMode,
  instituteId: string
): Promise<OwnerWorkspaceData> {
  if (mode === 'preview') {
    const db = loadPreviewDb();
    const institute = db.institutes.find((i) => i.id === instituteId);
    if (!institute) throw new Error('Institute not found.');
    let schedules = db.batch_schedules.filter((b) => b.institute_id === instituteId);
    if (schedules.length === 0) {
      schedules = createDefaultBatchSchedules(instituteId);
      db.batch_schedules.push(...schedules);
      savePreviewDb(db);
    }
    return {
      institute,
      students: db.students
        .filter((s) => s.institute_id === instituteId)
        .sort((a, b) => a.name.localeCompare(b.name)),
      payments: db.payments
        .filter((p) => p.institute_id === instituteId)
        .sort((a, b) => b.paid_at.localeCompare(a.paid_at)),
      attendance: db.attendance.filter((a) => a.institute_id === instituteId),
      teachers: db.teachers.filter((t) => t.institute_id === instituteId),
      batchSchedules: schedules,
      paymentRequests: db.payment_requests
        .filter((r) => r.institute_id === instituteId)
        .sort((a, b) => b.created_at.localeCompare(a.created_at)),
      platformSettings: db.platform_settings,
    };
  }

  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');

  const [instRes, stuRes, payRes, attRes, tchRes, batchRes, reqRes, setRes] =
    await Promise.all([
      supabase.from('institutes').select('*').eq('id', instituteId).single(),
      supabase.from('students').select('*').eq('institute_id', instituteId).order('name'),
      supabase.from('payments').select('*').eq('institute_id', instituteId).order('paid_at', { ascending: false }),
      supabase.from('attendance').select('*').eq('institute_id', instituteId),
      supabase.from('teachers').select('*').eq('institute_id', instituteId).order('name'),
      supabase.from('batch_schedules').select('*').eq('institute_id', instituteId).order('created_at'),
      supabase.from('payment_requests').select('*').eq('institute_id', instituteId).order('created_at', { ascending: false }),
      supabase.from('platform_settings').select('*').eq('id', 1).maybeSingle(),
    ]);

  if (instRes.error) throw new Error(instRes.error.message);

  let batchSchedules = (batchRes.data || []) as BatchSchedule[];
  if (batchSchedules.length === 0) {
    const defaults = createDefaultBatchSchedules(instituteId).map((s) => ({
      institute_id: instituteId,
      title: s.title,
      description: s.description,
      slots: s.slots,
      is_demo: false,
    }));
    const inserted = await supabase.from('batch_schedules').insert(defaults).select();
    batchSchedules = (inserted.data || []) as BatchSchedule[];
  }

  return {
    institute: instRes.data as Institute,
    students: (stuRes.data || []) as Student[],
    payments: (payRes.data || []) as Payment[],
    attendance: (attRes.data || []) as Attendance[],
    teachers: (tchRes.data || []) as Teacher[],
    batchSchedules,
    paymentRequests: (reqRes.data || []) as PaymentRequest[],
    platformSettings: (setRes.data as PlatformSettings) || {
      id: 1,
      razorpay_payment_link: '',
      razorpay_payment_link_basic: '',
      razorpay_payment_link_pro: '',
      support_phone: '',
      updated_at: new Date().toISOString(),
    },
  };
}

// ============================================================================
// STUDENT PHOTO UPLOAD (Supabase Storage `student-photos`)
// ============================================================================

export async function uploadStudentPhoto(
  mode: DataSourceMode,
  instituteId: string,
  file: File
): Promise<string> {
  if (mode === 'preview') {
    return readFileAsDataUrl(file);
  }
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');

  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
  const filePath = `${instituteId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage.from(STORAGE_BUCKET).upload(filePath, file, {
    cacheControl: '3600',
    upsert: true,
  });
  if (error) throw new Error(`Photo upload failed: ${error.message}`);

  const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(filePath);
  return data.publicUrl;
}

// ============================================================================
// STUDENTS CRUD
// ============================================================================

export async function createStudent(
  mode: DataSourceMode,
  instituteId: string,
  payload: {
    name: string;
    phone: string;
    photo_url: string | null;
    plan_months: FeePlanMonths;
    fee_amount: number;
    start_date: string;
    expiry_date: string;
    teacher_id: string | null;
    batch_schedule_id: string | null;
    initial_fee_status: 'paid' | 'due';
  }
): Promise<Student> {
  const cleanPhone = normalizeIndianPhone(payload.phone);
  if (cleanPhone.length !== 10) throw new Error('Please enter a valid 10-digit mobile number.');

  if (mode === 'preview') {
    const db = loadPreviewDb();
    const stu: Student = {
      id: makeId('stu'),
      institute_id: instituteId,
      name: payload.name.trim(),
      phone: cleanPhone,
      photo_url: payload.photo_url,
      plan_months: payload.plan_months,
      fee_amount: Number(payload.fee_amount),
      start_date: payload.start_date,
      expiry_date: payload.expiry_date,
      teacher_id: payload.teacher_id || null,
      batch_schedule_id: payload.batch_schedule_id || null,
      initial_fee_status: payload.initial_fee_status,
      created_at: new Date().toISOString(),
    };
    db.students.unshift(stu);
    if (payload.initial_fee_status === 'paid') {
      db.payments.unshift({
        id: makeId('pay'),
        institute_id: instituteId,
        student_id: stu.id,
        student_name: stu.name,
        receipt_no: generateReceiptNo(),
        plan_months: stu.plan_months,
        amount: stu.fee_amount,
        mode: 'UPI',
        valid_till: stu.expiry_date,
        paid_at: new Date().toISOString(),
      });
    }
    savePreviewDb(db);
    return stu;
  }

  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');

  const { data, error } = await supabase
    .from('students')
    .insert({
      institute_id: instituteId,
      name: payload.name.trim(),
      phone: cleanPhone,
      photo_url: payload.photo_url,
      plan_months: payload.plan_months,
      fee_amount: Number(payload.fee_amount),
      start_date: payload.start_date,
      expiry_date: payload.expiry_date,
      teacher_id: payload.teacher_id || null,
      batch_schedule_id: payload.batch_schedule_id || null,
      initial_fee_status: payload.initial_fee_status,
    })
    .select()
    .single();
  if (error) throw new Error(error.message);

  const created = data as Student;
  if (payload.initial_fee_status === 'paid') {
    await supabase.from('payments').insert({
      institute_id: instituteId,
      student_id: created.id,
      student_name: created.name,
      receipt_no: generateReceiptNo(),
      plan_months: created.plan_months,
      amount: created.fee_amount,
      mode: 'UPI',
      valid_till: created.expiry_date,
    });
  }
  return created;
}

export async function deleteStudent(
  mode: DataSourceMode,
  studentId: string
): Promise<void> {
  if (mode === 'preview') {
    const db = loadPreviewDb();
    db.students = db.students.filter((s) => s.id !== studentId);
    db.payments = db.payments.filter((p) => p.student_id !== studentId);
    db.attendance = db.attendance.filter((a) => a.student_id !== studentId);
    savePreviewDb(db);
    return;
  }
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.from('students').delete().eq('id', studentId);
  if (error) throw new Error(error.message);
}

// ============================================================================
// PAYMENTS & DIGITAL RECEIPT GENERATION
// ============================================================================

export async function recordStudentPayment(
  mode: DataSourceMode,
  input: {
    instituteId: string;
    student: Student;
    planMonths: FeePlanMonths;
    amount: number;
    paymentMode: PaymentMode;
  }
): Promise<{ payment: Payment; updatedStudent: Student }> {
  const baseDate =
    daysRemaining(input.student.expiry_date) > 0
      ? input.student.expiry_date
      : todayISO();
  const validTill = addMonthsISO(baseDate, input.planMonths);
  const receiptNo = generateReceiptNo();

  if (mode === 'preview') {
    const db = loadPreviewDb();
    const payment: Payment = {
      id: makeId('pay'),
      institute_id: input.instituteId,
      student_id: input.student.id,
      student_name: input.student.name,
      receipt_no: receiptNo,
      plan_months: input.planMonths,
      amount: Number(input.amount),
      mode: input.paymentMode,
      valid_till: validTill,
      paid_at: new Date().toISOString(),
    };
    db.payments.unshift(payment);
    const idx = db.students.findIndex((s) => s.id === input.student.id);
    if (idx !== -1) {
      db.students[idx] = {
        ...db.students[idx],
        plan_months: input.planMonths,
        fee_amount: Number(input.amount),
        expiry_date: validTill,
        initial_fee_status: 'paid',
      };
    }
    savePreviewDb(db);
    return {
      payment,
      updatedStudent: idx !== -1 ? db.students[idx] : { ...input.student, expiry_date: validTill },
    };
  }

  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');

  const { data: payData, error: payErr } = await supabase
    .from('payments')
    .insert({
      institute_id: input.instituteId,
      student_id: input.student.id,
      student_name: input.student.name,
      receipt_no: receiptNo,
      plan_months: input.planMonths,
      amount: Number(input.amount),
      mode: input.paymentMode,
      valid_till: validTill,
    })
    .select()
    .single();
  if (payErr) throw new Error(payErr.message);

  const { data: stuData, error: stuErr } = await supabase
    .from('students')
    .update({
      plan_months: input.planMonths,
      fee_amount: Number(input.amount),
      expiry_date: validTill,
      initial_fee_status: 'paid',
    })
    .eq('id', input.student.id)
    .select()
    .single();
  if (stuErr) throw new Error(stuErr.message);

  return {
    payment: payData as Payment,
    updatedStudent: stuData as Student,
  };
}

// ============================================================================
// RECEPTION CHECK-IN DESK (KIOSK)
// ============================================================================

export async function kioskCheckInByPhone(
  mode: DataSourceMode,
  institute: Institute,
  phoneRaw: string
): Promise<CheckInResult> {
  const cleanPhone = normalizeIndianPhone(phoneRaw);
  const today = todayISO();

  if (mode === 'preview') {
    const db = loadPreviewDb();
    const student = db.students.find(
      (s) => s.institute_id === institute.id && normalizeIndianPhone(s.phone) === cleanPhone
    );
    if (!student) {
      return { found: false };
    }
    const status = getStudentStatus(student.expiry_date, student.initial_fee_status);
    const left = daysRemaining(student.expiry_date);
    let alreadyCheckedIn = false;
    let checkedInAt = new Date().toISOString();

    if (status === 'active') {
      const existing = db.attendance.find(
        (a) => a.student_id === student.id && a.date === today
      );
      if (existing) {
        alreadyCheckedIn = true;
        checkedInAt = existing.checked_in_at;
      } else {
        db.attendance.unshift({
          id: makeId('att'),
          institute_id: institute.id,
          student_id: student.id,
          date: today,
          checked_in_at: checkedInAt,
        });
        savePreviewDb(db);
      }
    }

    return {
      found: true,
      status,
      student,
      daysLeft: left,
      alreadyCheckedIn,
      checkedInAt,
      instituteName: institute.name,
    };
  }

  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');

  const { data: students, error } = await supabase
    .from('students')
    .select('*')
    .eq('institute_id', institute.id);
  if (error) throw new Error(error.message);

  const student = ((students || []) as Student[]).find(
    (s) => normalizeIndianPhone(s.phone) === cleanPhone
  );
  if (!student) return { found: false };

  const status = getStudentStatus(student.expiry_date, student.initial_fee_status);
  const left = daysRemaining(student.expiry_date);
  let alreadyCheckedIn = false;
  let checkedInAt = new Date().toISOString();

  if (status === 'active') {
    const { data: existing } = await supabase
      .from('attendance')
      .select('*')
      .eq('student_id', student.id)
      .eq('date', today)
      .maybeSingle();

    if (existing) {
      alreadyCheckedIn = true;
      checkedInAt = (existing as Attendance).checked_in_at;
    } else {
      const { data: inserted } = await supabase
        .from('attendance')
        .insert({
          institute_id: institute.id,
          student_id: student.id,
          date: today,
          checked_in_at: checkedInAt,
        })
        .select()
        .single();
      if (inserted) {
        checkedInAt = (inserted as Attendance).checked_in_at;
      }
    }
  }

  return {
    found: true,
    status,
    student,
    daysLeft: left,
    alreadyCheckedIn,
    checkedInAt,
    instituteName: institute.name,
  };
}

// ============================================================================
// BATCH SCHEDULES & TEACHERS
// ============================================================================

export async function saveBatchSchedule(
  mode: DataSourceMode,
  schedule: BatchSchedule
): Promise<BatchSchedule> {
  if (mode === 'preview') {
    const db = loadPreviewDb();
    const idx = db.batch_schedules.findIndex((b) => b.id === schedule.id);
    if (idx >= 0) {
      db.batch_schedules[idx] = schedule;
    } else {
      db.batch_schedules.push(schedule);
    }
    savePreviewDb(db);
    return schedule;
  }

  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');

  const payload = {
    institute_id: schedule.institute_id,
    title: schedule.title.trim(),
    description: schedule.description.trim(),
    slots: schedule.slots,
  };

  if (schedule.id.startsWith('new-')) {
    const { data, error } = await supabase
      .from('batch_schedules')
      .insert(payload)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as BatchSchedule;
  }

  const { data, error } = await supabase
    .from('batch_schedules')
    .update(payload)
    .eq('id', schedule.id)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as BatchSchedule;
}

export async function deleteBatchSchedule(
  mode: DataSourceMode,
  scheduleId: string
): Promise<void> {
  if (mode === 'preview') {
    const db = loadPreviewDb();
    db.batch_schedules = db.batch_schedules.filter((b) => b.id !== scheduleId);
    savePreviewDb(db);
    return;
  }
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.from('batch_schedules').delete().eq('id', scheduleId);
  if (error) throw new Error(error.message);
}

export async function createTeacher(
  mode: DataSourceMode,
  instituteId: string,
  input: { name: string; subject: string; phone: string }
): Promise<Teacher> {
  const cleanPhone = normalizeIndianPhone(input.phone);
  if (mode === 'preview') {
    const db = loadPreviewDb();
    const tch: Teacher = {
      id: makeId('tch'),
      institute_id: instituteId,
      name: input.name.trim(),
      subject: input.subject.trim(),
      phone: cleanPhone,
      created_at: new Date().toISOString(),
    };
    db.teachers.push(tch);
    savePreviewDb(db);
    return tch;
  }

  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase
    .from('teachers')
    .insert({
      institute_id: instituteId,
      name: input.name.trim(),
      subject: input.subject.trim(),
      phone: cleanPhone,
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as Teacher;
}

export async function deleteTeacher(mode: DataSourceMode, teacherId: string): Promise<void> {
  if (mode === 'preview') {
    const db = loadPreviewDb();
    db.teachers = db.teachers.filter((t) => t.id !== teacherId);
    savePreviewDb(db);
    return;
  }
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.from('teachers').delete().eq('id', teacherId);
  if (error) throw new Error(error.message);
}

// ============================================================================
// INSTITUTE SETTINGS, SUBSCRIPTION & DEMO DATA
// ============================================================================

export async function updateInstituteFeePlans(
  mode: DataSourceMode,
  instituteId: string,
  feePlans: FeePlanPricing
): Promise<Institute> {
  if (mode === 'preview') {
    const db = loadPreviewDb();
    const idx = db.institutes.findIndex((i) => i.id === instituteId);
    if (idx === -1) throw new Error('Institute not found.');
    db.institutes[idx] = { ...db.institutes[idx], fee_plans: feePlans };
    savePreviewDb(db);
    return db.institutes[idx];
  }
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase
    .from('institutes')
    .update({ fee_plans: feePlans })
    .eq('id', instituteId)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as Institute;
}

export async function submitPaymentRequest(
  mode: DataSourceMode,
  institute: Institute,
  plan: PlanTier,
  note: string
): Promise<PaymentRequest> {
  const amount = PLAN_PRICES_INR[plan];
  if (mode === 'preview') {
    const db = loadPreviewDb();
    const req: PaymentRequest = {
      id: makeId('preq'),
      institute_id: institute.id,
      institute_name: institute.name,
      institute_code: institute.institute_code,
      plan,
      amount,
      note: note.trim(),
      status: 'pending',
      created_at: new Date().toISOString(),
      resolved_at: null,
    };
    db.payment_requests.unshift(req);
    savePreviewDb(db);
    return req;
  }

  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase
    .from('payment_requests')
    .insert({
      institute_id: institute.id,
      institute_name: institute.name,
      institute_code: institute.institute_code,
      plan,
      amount,
      note: note.trim(),
      status: 'pending',
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as PaymentRequest;
}

export async function loadDemoDataForInstitute(
  mode: DataSourceMode,
  institute: Institute,
  existingSchedules: BatchSchedule[]
): Promise<void> {
  const bundle = buildDemoRecordsForInstitute(institute, existingSchedules);

  if (mode === 'preview') {
    const db = loadPreviewDb();
    // Avoid duplicating demo records if clicked twice
    db.teachers = db.teachers.filter((t) => !(t.institute_id === institute.id && t.is_demo));
    db.students = db.students.filter((s) => !(s.institute_id === institute.id && s.is_demo));
    db.payments = db.payments.filter((p) => !(p.institute_id === institute.id && p.is_demo));
    db.attendance = db.attendance.filter((a) => !(a.institute_id === institute.id && a.is_demo));
    db.teachers.push(...bundle.teachers);
    db.students.push(...bundle.students);
    db.payments.push(...bundle.payments);
    db.attendance.push(...bundle.attendance);
    savePreviewDb(db);
    return;
  }

  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');

  // Clean existing demo rows first so load is idempotent
  await clearDemoDataForInstitute(mode, institute.id);

  const { data: insertedTeachers, error: tErr } = await supabase
    .from('teachers')
    .insert(
      bundle.teachers.map((t) => ({
        institute_id: institute.id,
        name: t.name,
        subject: t.subject,
        phone: t.phone,
        is_demo: true,
      }))
    )
    .select();
  if (tErr) throw new Error(tErr.message);

  const teacherMap = new Map<string, string>();
  bundle.teachers.forEach((oldT, idx) => {
    const newT = insertedTeachers?.[idx] as Teacher | undefined;
    if (newT) teacherMap.set(oldT.id, newT.id);
  });

  const { data: insertedStudents, error: sErr } = await supabase
    .from('students')
    .insert(
      bundle.students.map((s) => ({
        institute_id: institute.id,
        name: s.name,
        phone: s.phone,
        photo_url: s.photo_url,
        plan_months: s.plan_months,
        fee_amount: s.fee_amount,
        start_date: s.start_date,
        expiry_date: s.expiry_date,
        teacher_id: s.teacher_id ? teacherMap.get(s.teacher_id) || null : null,
        batch_schedule_id: s.batch_schedule_id,
        initial_fee_status: s.initial_fee_status,
        is_demo: true,
      }))
    )
    .select();
  if (sErr) throw new Error(sErr.message);

  const studentMap = new Map<string, string>();
  bundle.students.forEach((oldS, idx) => {
    const newS = insertedStudents?.[idx] as Student | undefined;
    if (newS) studentMap.set(oldS.id, newS.id);
  });

  const paymentRows = bundle.payments
    .map((p) => {
      const mappedStudentId = studentMap.get(p.student_id);
      if (!mappedStudentId) return null;
      return {
        institute_id: institute.id,
        student_id: mappedStudentId,
        student_name: p.student_name,
        receipt_no: p.receipt_no,
        plan_months: p.plan_months,
        amount: p.amount,
        mode: p.mode,
        valid_till: p.valid_till,
        paid_at: p.paid_at,
        is_demo: true,
      };
    })
    .filter((row): row is NonNullable<typeof row> => row !== null);

  if (paymentRows.length > 0) {
    const { error: pErr } = await supabase.from('payments').insert(paymentRows);
    if (pErr) throw new Error(pErr.message);
  }

  const attendanceRows = bundle.attendance
    .map((a) => {
      const mappedStudentId = studentMap.get(a.student_id);
      if (!mappedStudentId) return null;
      return {
        institute_id: institute.id,
        student_id: mappedStudentId,
        date: a.date,
        checked_in_at: a.checked_in_at,
        is_demo: true,
      };
    })
    .filter((row): row is NonNullable<typeof row> => row !== null);

  if (attendanceRows.length > 0) {
    await supabase.from('attendance').upsert(attendanceRows, { onConflict: 'student_id,date' });
  }
}

export async function clearDemoDataForInstitute(
  mode: DataSourceMode,
  instituteId: string
): Promise<void> {
  if (mode === 'preview') {
    const db = loadPreviewDb();
    db.attendance = db.attendance.filter((a) => !(a.institute_id === instituteId && a.is_demo));
    db.payments = db.payments.filter((p) => !(p.institute_id === instituteId && p.is_demo));
    db.students = db.students.filter((s) => !(s.institute_id === instituteId && s.is_demo));
    db.teachers = db.teachers.filter((t) => !(t.institute_id === instituteId && t.is_demo));
    savePreviewDb(db);
    return;
  }

  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');

  await supabase.from('attendance').delete().eq('institute_id', instituteId).eq('is_demo', true);
  await supabase.from('payments').delete().eq('institute_id', instituteId).eq('is_demo', true);
  await supabase.from('students').delete().eq('institute_id', instituteId).eq('is_demo', true);
  await supabase.from('teachers').delete().eq('institute_id', instituteId).eq('is_demo', true);
}

// ============================================================================
// SUPER ADMIN OPERATIONS
// ============================================================================

export async function loadSuperAdminData(mode: DataSourceMode): Promise<{
  institutes: Institute[];
  paymentRequests: PaymentRequest[];
  platformSettings: PlatformSettings;
}> {
  if (mode === 'preview') {
    const db = loadPreviewDb();
    return {
      institutes: [...db.institutes].sort((a, b) => b.created_at.localeCompare(a.created_at)),
      paymentRequests: [...db.payment_requests].sort((a, b) => b.created_at.localeCompare(a.created_at)),
      platformSettings: db.platform_settings,
    };
  }

  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');

  const [instRes, reqRes, setRes] = await Promise.all([
    supabase.from('institutes').select('*').order('created_at', { ascending: false }),
    supabase.from('payment_requests').select('*').order('created_at', { ascending: false }),
    supabase.from('platform_settings').select('*').eq('id', 1).maybeSingle(),
  ]);

  if (instRes.error) throw new Error(instRes.error.message);

  return {
    institutes: (instRes.data || []) as Institute[],
    paymentRequests: (reqRes.data || []) as PaymentRequest[],
    platformSettings: (setRes.data as PlatformSettings) || {
      id: 1,
      razorpay_payment_link: '',
      razorpay_payment_link_basic: '',
      razorpay_payment_link_pro: '',
      support_phone: '',
      updated_at: new Date().toISOString(),
    },
  };
}

export async function setInstituteStatus(
  mode: DataSourceMode,
  instituteId: string,
  status: InstituteStatus
): Promise<void> {
  if (mode === 'preview') {
    const db = loadPreviewDb();
    const idx = db.institutes.findIndex((i) => i.id === instituteId);
    if (idx !== -1) {
      db.institutes[idx] = { ...db.institutes[idx], status };
      savePreviewDb(db);
    }
    return;
  }
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase
    .from('institutes')
    .update({ status })
    .eq('id', instituteId);
  if (error) throw new Error(error.message);
}

export async function approvePaymentRequest(
  mode: DataSourceMode,
  request: PaymentRequest
): Promise<void> {
  const now = new Date().toISOString();
  if (mode === 'preview') {
    const db = loadPreviewDb();
    const rIdx = db.payment_requests.findIndex((r) => r.id === request.id);
    if (rIdx !== -1) {
      db.payment_requests[rIdx] = {
        ...db.payment_requests[rIdx],
        status: 'approved',
        resolved_at: now,
      };
    }
    const iIdx = db.institutes.findIndex((i) => i.id === request.institute_id);
    if (iIdx !== -1) {
      db.institutes[iIdx] = {
        ...db.institutes[iIdx],
        plan: request.plan,
        status: 'active',
      };
    }
    savePreviewDb(db);
    return;
  }

  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');

  const { error: rErr } = await supabase
    .from('payment_requests')
    .update({ status: 'approved', resolved_at: now })
    .eq('id', request.id);
  if (rErr) throw new Error(rErr.message);

  const { error: iErr } = await supabase
    .from('institutes')
    .update({ plan: request.plan, status: 'active' })
    .eq('id', request.institute_id);
  if (iErr) throw new Error(iErr.message);
}

export async function savePlatformSettings(
  mode: DataSourceMode,
  settings: {
    razorpay_payment_link: string;
    razorpay_payment_link_basic?: string;
    razorpay_payment_link_pro?: string;
    support_phone?: string;
  }
): Promise<PlatformSettings> {
  const updated: PlatformSettings = {
    id: 1,
    razorpay_payment_link: settings.razorpay_payment_link.trim(),
    razorpay_payment_link_basic: (
      settings.razorpay_payment_link_basic || settings.razorpay_payment_link
    ).trim(),
    razorpay_payment_link_pro: (
      settings.razorpay_payment_link_pro || settings.razorpay_payment_link
    ).trim(),
    support_phone: (settings.support_phone || '').trim(),
    updated_at: new Date().toISOString(),
  };

  if (mode === 'preview') {
    const db = loadPreviewDb();
    db.platform_settings = updated;
    savePreviewDb(db);
    return updated;
  }

  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');

  const { data, error } = await supabase
    .from('platform_settings')
    .upsert(updated, { onConflict: 'id' })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as PlatformSettings;
}
