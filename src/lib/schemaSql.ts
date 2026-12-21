export const SUPABASE_SETUP_SQL = `-- ============================================================================
-- CLASSDESK MULTI-TENANT COACHING & TUITION MANAGEMENT SAAS
-- Complete Supabase Schema, Row Level Security (RLS), Functions & Storage
-- Run this entire script once in your Supabase SQL Editor.
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. INSTITUTES
create table if not exists public.institutes (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid unique references auth.users(id) on delete set null,
  owner_name text not null,
  owner_email text not null unique,
  name text not null,
  city text not null,
  phone text not null,
  institute_code text not null unique,
  plan text not null default 'basic' check (plan in ('basic', 'pro')),
  status text not null default 'trial' check (status in ('trial', 'active', 'inactive')),
  trial_ends_at timestamptz not null default (now() + interval '14 days'),
  fee_plans jsonb not null default '{"months_1": 1500, "months_3": 4200, "months_6": 8000}'::jsonb,
  created_at timestamptz not null default now()
);

-- 2. TEACHERS
create table if not exists public.teachers (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes(id) on delete cascade,
  name text not null,
  subject text not null,
  phone text not null,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

-- 3. BATCH SCHEDULES
create table if not exists public.batch_schedules (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes(id) on delete cascade,
  title text not null,
  description text not null default '',
  slots jsonb not null default '[]'::jsonb,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

-- 4. STUDENTS
create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes(id) on delete cascade,
  name text not null,
  phone text not null,
  photo_url text,
  plan_months int not null default 1 check (plan_months in (1, 3, 6)),
  fee_amount numeric(10,2) not null default 1500,
  start_date date not null default current_date,
  expiry_date date not null default (current_date + interval '1 month'),
  teacher_id uuid references public.teachers(id) on delete set null,
  batch_schedule_id uuid references public.batch_schedules(id) on delete set null,
  initial_fee_status text not null default 'paid' check (initial_fee_status in ('paid', 'due')),
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

-- 5. PAYMENTS
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  student_name text not null,
  receipt_no text not null,
  plan_months int not null check (plan_months in (1, 3, 6)),
  amount numeric(10,2) not null,
  mode text not null check (mode in ('Cash', 'UPI', 'Card')),
  valid_till date not null,
  paid_at timestamptz not null default now(),
  is_demo boolean not null default false
);

-- 6. ATTENDANCE
create table if not exists public.attendance (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  date date not null default current_date,
  checked_in_at timestamptz not null default now(),
  is_demo boolean not null default false,
  unique (student_id, date)
);

-- 7. PAYMENT REQUESTS (SAAS SUBSCRIPTION UPGRADES)
create table if not exists public.payment_requests (
  id uuid primary key default gen_random_uuid(),
  institute_id uuid not null references public.institutes(id) on delete cascade,
  institute_name text not null,
  institute_code text not null,
  plan text not null check (plan in ('basic', 'pro')),
  amount numeric(10,2) not null,
  note text not null default '',
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

-- 8. PLATFORM SETTINGS (SUPER ADMIN)
create table if not exists public.platform_settings (
  id int primary key default 1 check (id = 1),
  razorpay_payment_link text not null default '',
  razorpay_payment_link_basic text not null default '',
  razorpay_payment_link_pro text not null default '',
  support_phone text not null default '9876543210',
  updated_at timestamptz not null default now()
);

insert into public.platform_settings (id, razorpay_payment_link, razorpay_payment_link_basic, razorpay_payment_link_pro)
values (1, '', '', '')
on conflict (id) do nothing;

-- INDEXES FOR FAST MULTI-TENANT QUERIES
create index if not exists idx_students_institute on public.students(institute_id);
create index if not exists idx_students_phone on public.students(institute_id, phone);
create index if not exists idx_payments_institute on public.payments(institute_id);
create index if not exists idx_attendance_institute_date on public.attendance(institute_id, date);
create index if not exists idx_teachers_institute on public.teachers(institute_id);
create index if not exists idx_batch_schedules_institute on public.batch_schedules(institute_id);
create index if not exists idx_payment_requests_status on public.payment_requests(status);

-- HELPER FUNCTIONS FOR RLS
create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
as $$
  select lower(coalesce(auth.jwt() ->> 'email', '')) = 'admin@classdesk.in';
$$;

create or replace function public.my_institute_id()
returns uuid
language sql
stable
security definer
as $$
  select id from public.institutes where owner_user_id = auth.uid() limit 1;
$$;

-- PASSWORDLESS STUDENT PORTAL LOOKUP RPC
create or replace function public.student_portal_lookup(
  p_institute_code text,
  p_phone text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_inst public.institutes;
  v_student public.students;
  v_teacher public.teachers;
  v_batch public.batch_schedules;
  v_payments jsonb;
  v_attendance jsonb;
begin
  select * into v_inst
  from public.institutes
  where upper(institute_code) = upper(trim(p_institute_code))
  limit 1;

  if not found then
    return null;
  end if;

  select * into v_student
  from public.students
  where institute_id = v_inst.id
    and right(regexp_replace(phone, '\\D', '', 'g'), 10) = right(regexp_replace(p_phone, '\\D', '', 'g'), 10)
  limit 1;

  if not found then
    return null;
  end if;

  if v_student.teacher_id is not null then
    select * into v_teacher from public.teachers where id = v_student.teacher_id;
  end if;

  if v_student.batch_schedule_id is not null then
    select * into v_batch from public.batch_schedules where id = v_student.batch_schedule_id;
  end if;

  select coalesce(jsonb_agg(p order by p.paid_at desc), '[]'::jsonb)
    into v_payments
  from public.payments p
  where p.student_id = v_student.id;

  select coalesce(jsonb_agg(a order by a.date desc), '[]'::jsonb)
    into v_attendance
  from public.attendance a
  where a.student_id = v_student.id;

  return jsonb_build_object(
    'institute', to_jsonb(v_inst),
    'student', to_jsonb(v_student),
    'teacher', case when v_teacher.id is not null then to_jsonb(v_teacher) else null end,
    'batchSchedule', case when v_batch.id is not null then to_jsonb(v_batch) else null end,
    'payments', v_payments,
    'attendance', v_attendance
  );
end;
$$;

grant execute on function public.student_portal_lookup(text, text) to anon, authenticated;

-- ENABLE ROW LEVEL SECURITY ON ALL 8 TABLES
alter table public.institutes enable row level security;
alter table public.teachers enable row level security;
alter table public.batch_schedules enable row level security;
alter table public.students enable row level security;
alter table public.payments enable row level security;
alter table public.attendance enable row level security;
alter table public.payment_requests enable row level security;
alter table public.platform_settings enable row level security;

-- INSTITUTES POLICIES
drop policy if exists "institutes_select_own_or_admin" on public.institutes;
create policy "institutes_select_own_or_admin" on public.institutes
  for select using (owner_user_id = auth.uid() or public.is_super_admin());

drop policy if exists "institutes_insert_own" on public.institutes;
create policy "institutes_insert_own" on public.institutes
  for insert with check (owner_user_id = auth.uid() or public.is_super_admin());

drop policy if exists "institutes_update_own_or_admin" on public.institutes;
create policy "institutes_update_own_or_admin" on public.institutes
  for update using (owner_user_id = auth.uid() or public.is_super_admin());

-- TEACHERS POLICIES
drop policy if exists "teachers_tenant_isolation" on public.teachers;
create policy "teachers_tenant_isolation" on public.teachers
  for all using (institute_id = public.my_institute_id() or public.is_super_admin())
  with check (institute_id = public.my_institute_id() or public.is_super_admin());

-- BATCH SCHEDULES POLICIES
drop policy if exists "batch_schedules_tenant_isolation" on public.batch_schedules;
create policy "batch_schedules_tenant_isolation" on public.batch_schedules
  for all using (institute_id = public.my_institute_id() or public.is_super_admin())
  with check (institute_id = public.my_institute_id() or public.is_super_admin());

-- STUDENTS POLICIES
drop policy if exists "students_tenant_isolation" on public.students;
create policy "students_tenant_isolation" on public.students
  for all using (institute_id = public.my_institute_id() or public.is_super_admin())
  with check (institute_id = public.my_institute_id() or public.is_super_admin());

-- PAYMENTS POLICIES
drop policy if exists "payments_tenant_isolation" on public.payments;
create policy "payments_tenant_isolation" on public.payments
  for all using (institute_id = public.my_institute_id() or public.is_super_admin())
  with check (institute_id = public.my_institute_id() or public.is_super_admin());

-- ATTENDANCE POLICIES
drop policy if exists "attendance_tenant_isolation" on public.attendance;
create policy "attendance_tenant_isolation" on public.attendance
  for all using (institute_id = public.my_institute_id() or public.is_super_admin())
  with check (institute_id = public.my_institute_id() or public.is_super_admin());

-- PAYMENT REQUESTS POLICIES
drop policy if exists "payment_requests_select_own_or_admin" on public.payment_requests;
create policy "payment_requests_select_own_or_admin" on public.payment_requests
  for select using (institute_id = public.my_institute_id() or public.is_super_admin());

drop policy if exists "payment_requests_insert_own" on public.payment_requests;
create policy "payment_requests_insert_own" on public.payment_requests
  for insert with check (institute_id = public.my_institute_id() or public.is_super_admin());

drop policy if exists "payment_requests_update_admin" on public.payment_requests;
create policy "payment_requests_update_admin" on public.payment_requests
  for update using (public.is_super_admin());

-- PLATFORM SETTINGS POLICIES
drop policy if exists "platform_settings_read_all" on public.platform_settings;
create policy "platform_settings_read_all" on public.platform_settings
  for select using (true);

drop policy if exists "platform_settings_write_admin" on public.platform_settings;
create policy "platform_settings_write_admin" on public.platform_settings
  for all using (public.is_super_admin())
  with check (public.is_super_admin());

-- STORAGE BUCKET: student-photos (Public)
insert into storage.buckets (id, name, public)
values ('student-photos', 'student-photos', true)
on conflict (id) do update set public = true;

drop policy if exists "student_photos_public_read" on storage.objects;
create policy "student_photos_public_read" on storage.objects
  for select using (bucket_id = 'student-photos');

drop policy if exists "student_photos_auth_upload" on storage.objects;
create policy "student_photos_auth_upload" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'student-photos');

drop policy if exists "student_photos_auth_update" on storage.objects;
create policy "student_photos_auth_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'student-photos');

drop policy if exists "student_photos_auth_delete" on storage.objects;
create policy "student_photos_auth_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'student-photos');
`;
