import {
  Calendar,
  Clock,
  LogOut,
  MessageCircle,
  Phone,
  ReceiptIndianRupee,
} from 'lucide-react';
import type { StudentPortalBundle } from '../types';
import {
  buildStudentRenewalWhatsAppUrl,
  daysRemaining,
  formatDateIN,
  formatINR,
  getPlanLabel,
  getStudentStatus,
  getTodayDayShort,
} from '../lib/utils';
import { Avatar } from './Avatar';
import { BrandMark } from './BrandMark';
import { PWAInstallButton } from './PWAInstallButton';

interface StudentPassAppProps {
  bundle: StudentPortalBundle;
  onLogout: () => void;
}

export function StudentPassApp({ bundle, onLogout }: StudentPassAppProps) {
  const { institute, student, teacher, batchSchedule, payments, attendance } = bundle;

  const left = daysRemaining(student.expiry_date);
  const clampedLeft = Math.max(0, left);
  const totalCycleDays = student.plan_months * 30;
  const pct = Math.min(1, Math.max(0, clampedLeft / Math.max(1, totalCycleDays)));
  const status = getStudentStatus(student.expiry_date, student.initial_fee_status);

  // SVG Ring Math
  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - pct);
  const ringColor =
    status === 'expired' ? '#DC2626' : status === 'due_today' || left <= 5 ? '#D97706' : '#059669';

  // Today's Schedule
  const todayDay = getTodayDayShort();
  const todaySlots = (batchSchedule?.slots || []).filter((s) => s.day === todayDay);

  // Monthly Attendance Calendar
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const monthLabel = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' }).format(now);
  const firstDayOfWeek = new Date(year, month, 1).getDay(); // 0=Sun
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const presentDatesSet = new Set(attendance.map((a) => a.date.slice(0, 10)));
  const monthKeyPrefix = `${year}-${String(month + 1).padStart(2, '0')}`;
  const presentCountThisMonth = attendance.filter((a) => a.date.startsWith(monthKeyPrefix)).length;

  const renewWaUrl = buildStudentRenewalWhatsAppUrl({
    ownerPhone: institute.phone,
    instituteName: institute.name,
    instituteCode: institute.institute_code,
    studentName: student.name,
    studentPhone: student.phone,
    planMonths: student.plan_months,
    amount: student.fee_amount,
    expiryDate: student.expiry_date,
  });

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 pb-24 lg:pb-12">
      {/* Compact Sticky Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <BrandMark size="sm" />
          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:block">
              <PWAInstallButton />
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:py-8">
        {/* Mobile-first single col, expands cleanly to 12-col desktop */}
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Column: Pass Hero Ring + Teacher Card + Renew Button */}
          <div className="space-y-6 lg:col-span-5">
            <section className="rounded-2xl border border-slate-200 bg-white p-6 text-center">
              <div className="flex items-center justify-between text-left">
                <div>
                  <p className="text-xs font-semibold text-blue-700">{institute.name}</p>
                  <p className="font-mono text-[11px] text-slate-500">
                    Code {institute.institute_code}
                  </p>
                </div>
                <span
                  className={`rounded-md border px-2.5 py-1 text-xs font-semibold ${
                    status === 'active'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : status === 'due_today'
                        ? 'border-amber-200 bg-amber-50 text-amber-800'
                        : 'border-red-200 bg-red-50 text-red-800'
                  }`}
                >
                  {status === 'active' ? 'Active' : status === 'due_today' ? 'Due Today' : 'Overdue'}
                </span>
              </div>

              <div className="mt-5 flex flex-col items-center">
                <Avatar name={student.name} src={student.photo_url} size="lg" />
                <h1 className="mt-3 text-xl font-extrabold text-slate-900">{student.name}</h1>
                <p className="font-mono text-xs text-slate-500 tabular-nums">{student.phone}</p>
              </div>

              {/* Circular Days Remaining Ring */}
              <div className="relative mx-auto mt-6 flex h-44 w-44 items-center justify-center">
                <svg className="h-44 w-44 -rotate-90" viewBox="0 0 160 160" aria-hidden="true">
                  <circle
                    cx="80"
                    cy="80"
                    r={radius}
                    fill="none"
                    stroke="#E2E8F0"
                    strokeWidth="12"
                  />
                  <circle
                    cx="80"
                    cy="80"
                    r={radius}
                    fill="none"
                    stroke={ringColor}
                    strokeWidth="12"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    className="transition-all duration-500"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-mono text-4xl font-extrabold text-slate-900 tabular-nums">
                    {left < 0 ? 0 : left}
                  </span>
                  <span className="text-xs font-semibold text-slate-500">
                    {left < 0 ? 'Days Overdue' : 'Days Left'}
                  </span>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 text-left text-xs">
                <div>
                  <p className="text-slate-500">Plan</p>
                  <p className="mt-0.5 font-bold text-slate-900">{getPlanLabel(student.plan_months)}</p>
                </div>
                <div className="text-right">
                  <p className="text-slate-500">Valid Till</p>
                  <p className="mt-0.5 font-mono font-bold text-slate-900 tabular-nums">
                    {formatDateIN(student.expiry_date)}
                  </p>
                </div>
              </div>

              <a
                href={renewWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-emerald-700"
              >
                <MessageCircle className="h-4 w-4" />
                Renew on WhatsApp
              </a>
            </section>

            {/* Assigned Teacher Card */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-semibold text-slate-500">Assigned Teacher</p>
              {teacher ? (
                <div className="mt-3 flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar name={teacher.name} size="md" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-900">{teacher.name}</p>
                      <p className="truncate text-xs text-slate-500">{teacher.subject}</p>
                    </div>
                  </div>
                  <a
                    href={`tel:${teacher.phone}`}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-blue-700 px-4 text-xs font-bold text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0"
                  >
                    <Phone className="h-4 w-4" />
                    Call
                  </a>
                </div>
              ) : (
                <p className="mt-2 text-xs text-slate-500">
                  No teacher assigned yet. Contact your institute reception.
                </p>
              )}
            </section>
          </div>

          {/* Right Column: Today's Schedule, Monthly Attendance Calendar, Payment History */}
          <div className="space-y-6 lg:col-span-7">
            {/* Today's Class Schedule */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-blue-700" />
                  <h2 className="text-base font-bold text-slate-900">
                    Today’s Class Schedule ({todayDay})
                  </h2>
                </div>
                <span className="text-xs font-medium text-slate-500">
                  {batchSchedule?.title || 'Batch'}
                </span>
              </div>

              {todaySlots.length === 0 ? (
                <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50 p-4 text-sm text-slate-600">
                  No classes scheduled for {todayDay}. Enjoy your self-study / revision day!
                </div>
              ) : (
                <ul className="mt-4 space-y-2.5">
                  {todaySlots.map((slot, idx) => (
                    <li
                      key={idx}
                      className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3"
                    >
                      <div>
                        <p className="text-sm font-bold text-slate-900">{slot.subject}</p>
                        {slot.room && <p className="text-xs text-slate-500">{slot.room}</p>}
                      </div>
                      <span className="font-mono text-xs font-semibold text-blue-700 tabular-nums whitespace-nowrap">
                        {slot.time}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Monthly Attendance Calendar */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-emerald-700" />
                  <h2 className="text-base font-bold text-slate-900">
                    Attendance Calendar — {monthLabel}
                  </h2>
                </div>
                <span className="font-mono text-xs font-bold text-emerald-700 tabular-nums">
                  {presentCountThisMonth} Present
                </span>
              </div>

              <div className="mt-4 grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold text-slate-500">
                {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
                  <div key={i} className="py-1">{d}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1.5 text-center">
                {Array.from({ length: firstDayOfWeek }).map((_, idx) => (
                  <div key={`empty-${idx}`} />
                ))}
                {Array.from({ length: daysInMonth }).map((_, idx) => {
                  const dayNum = idx + 1;
                  const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
                  const isPresent = presentDatesSet.has(iso);
                  const isToday = dayNum === now.getDate();
                  return (
                    <div
                      key={iso}
                      className={`flex h-10 items-center justify-center rounded-lg font-mono text-xs font-semibold tabular-nums ${
                        isPresent
                          ? 'bg-emerald-600 text-white'
                          : isToday
                            ? 'border-2 border-blue-700 bg-blue-50 text-blue-800'
                            : 'bg-slate-50 text-slate-600'
                      }`}
                    >
                      {dayNum}
                    </div>
                  );
                })}
              </div>
              <div className="mt-3 flex items-center gap-4 text-[11px] text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded bg-emerald-600" /> Checked in
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded border-2 border-blue-700 bg-blue-50" /> Today
                </span>
              </div>
            </section>

            {/* Payment History */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex items-center gap-2">
                <ReceiptIndianRupee className="h-4 w-4 text-blue-700" />
                <h2 className="text-base font-bold text-slate-900">Payment History</h2>
              </div>

              {payments.length === 0 ? (
                <p className="mt-4 text-xs text-slate-500">No payments recorded yet.</p>
              ) : (
                <ul className="mt-4 divide-y divide-slate-100">
                  {payments.map((p) => (
                    <li key={p.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                      <div>
                        <p className="font-mono text-xs font-bold text-slate-900">{p.receipt_no}</p>
                        <p className="text-xs text-slate-500 tabular-nums">
                          {formatDateIN(p.paid_at)} · {getPlanLabel(p.plan_months)} · {p.mode}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-mono font-bold text-slate-900 tabular-nums">
                          {formatINR(p.amount)}
                        </p>
                        <p className="text-[11px] text-emerald-700 tabular-nums">
                          Till {formatDateIN(p.valid_till)}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      </main>

      {/* Sticky mobile bottom thumb-zone button */}
      <div className="fixed bottom-0 left-0 right-0 z-20 border-t border-slate-200 bg-white/95 p-3 backdrop-blur-xs lg:hidden">
        <a
          href={renewWaUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 text-sm font-bold text-white"
        >
          <MessageCircle className="h-4 w-4" />
          Renew on WhatsApp
        </a>
      </div>
    </div>
  );
}
