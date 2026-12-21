import {
  AlertCircle,
  CalendarClock,
  IndianRupee,
  MessageCircle,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Institute, Payment, Student } from '../../types';
import {
  buildFeeReminderWhatsAppUrl,
  daysRemaining,
  formatDateIN,
  formatINR,
  formatMonthShort,
  getMonthKeysLast6,
  getPlanLabel,
  getStudentStatus,
  todayISO,
} from '../../lib/utils';
import { Avatar } from '../Avatar';

interface OverviewTabProps {
  institute: Institute;
  students: Student[];
  payments: Payment[];
  onGoToFees: () => void;
  onGoToStudents: () => void;
}

export function OverviewTab({
  institute,
  students,
  payments,
  onGoToFees,
  onGoToStudents,
}: OverviewTabProps) {
  const currentMonthKey = todayISO().slice(0, 7);

  let activeCount = 0;
  let dueTodayCount = 0;
  let expiredCount = 0;

  const expiringSoon: Array<Student & { daysLeft: number }> = [];

  for (const stu of students) {
    const status = getStudentStatus(stu.expiry_date, stu.initial_fee_status);
    const left = daysRemaining(stu.expiry_date);
    if (status === 'active') activeCount += 1;
    else if (status === 'due_today') dueTodayCount += 1;
    else expiredCount += 1;

    if (left >= 0 && left <= 7) {
      expiringSoon.push({ ...stu, daysLeft: left });
    }
  }

  expiringSoon.sort((a, b) => a.daysLeft - b.daysLeft);

  const thisMonthIncome = payments
    .filter((p) => p.paid_at.slice(0, 7) === currentMonthKey)
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);

  const monthKeys = getMonthKeysLast6();
  const chartData = monthKeys.map((key) => {
    const total = payments
      .filter((p) => p.paid_at.slice(0, 7) === key)
      .reduce((sum, p) => sum + Number(p.amount || 0), 0);
    return {
      month: formatMonthShort(key),
      income: total,
    };
  });

  const kpis = [
    {
      label: 'Active Students',
      value: String(activeCount),
      sub: `${students.length} total enrolled`,
      icon: Users,
      tone: 'text-emerald-700',
      onClick: onGoToStudents,
    },
    {
      label: 'Fees Due Today',
      value: String(dueTodayCount),
      sub: 'Send reminder now',
      icon: CalendarClock,
      tone: 'text-amber-700',
      onClick: onGoToFees,
    },
    {
      label: 'Expired / Overdue',
      value: String(expiredCount),
      sub: 'Action required at desk',
      icon: AlertCircle,
      tone: 'text-red-700',
      onClick: onGoToFees,
    },
    {
      label: "This Month's Income",
      value: formatINR(thisMonthIncome),
      sub: formatMonthShort(currentMonthKey),
      icon: IndianRupee,
      tone: 'text-blue-700',
      onClick: undefined,
    },
  ];

  return (
    <div className="space-y-6">
      {/* 4 KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          const Tag = kpi.onClick ? 'button' : 'div';
          return (
            <Tag
              key={kpi.label}
              type={kpi.onClick ? 'button' : undefined}
              onClick={kpi.onClick}
              className={`rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors ${
                kpi.onClick ? 'hover:border-slate-300 hover:bg-slate-50/50' : ''
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-600">{kpi.label}</p>
                <Icon className={`h-4 w-4 ${kpi.tone}`} aria-hidden="true" />
              </div>
              <p className="mt-3 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {kpi.value}
              </p>
              <p className="mt-1 text-xs text-slate-500">{kpi.sub}</p>
            </Tag>
          );
        })}
      </div>

      {/* Main Split: 6-Month Chart + Expiring in Next 7 Days */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-7">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">6-Month Revenue</h2>
              <p className="text-xs text-slate-500">Total fee collections across UPI, Cash, and Card</p>
            </div>
            <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums">
              {formatINR(chartData.reduce((s, d) => s + d.income, 0))} total
            </span>
          </div>

          <div className="mt-6 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="month"
                  tick={{ fill: '#64748B', fontSize: 12 }}
                  axisLine={{ stroke: '#E2E8F0' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#64748B', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(val: number) => (val >= 1000 ? `₹${Math.round(val / 1000)}k` : `₹${val}`)}
                />
                <Tooltip
                  cursor={{ fill: '#F1F5F9' }}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    boxShadow: '0 4px 12px rgba(15,23,42,0.08)',
                    fontSize: '12px',
                  }}
                  formatter={(value) => [formatINR(Number(value ?? 0)), 'Revenue']}
                />
                <Bar dataKey="income" fill="#1D4ED8" radius={[6, 6, 0, 0]} maxBarSize={44} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">Expiring in Next 7 Days</h2>
              <p className="text-xs text-slate-500">1-click WhatsApp fee reminders</p>
            </div>
            <span className="font-mono text-xs font-semibold text-amber-700 tabular-nums">
              {expiringSoon.length} due
            </span>
          </div>

          {expiringSoon.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
              <p className="text-sm font-semibold text-slate-700">No fees expiring this week</p>
              <p className="mt-1 max-w-xs text-xs text-slate-500">
                Students whose fee cycle ends within the next 7 days will appear here automatically.
              </p>
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100">
              {expiringSoon.slice(0, 7).map((stu) => {
                const waUrl = buildFeeReminderWhatsAppUrl({
                  studentPhone: stu.phone,
                  studentName: stu.name,
                  instituteName: institute.name,
                  planMonths: stu.plan_months,
                  dueDate: stu.expiry_date,
                  amount: stu.fee_amount,
                });
                return (
                  <li key={stu.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar name={stu.name} src={stu.photo_url} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">{stu.name}</p>
                        <p className="truncate text-xs text-slate-500 tabular-nums">
                          {stu.daysLeft === 0 ? 'Due today' : `${stu.daysLeft}d left`} ·{' '}
                          {getPlanLabel(stu.plan_months)} · {formatINR(stu.fee_amount)}
                        </p>
                        <p className="text-[11px] text-slate-400 tabular-nums">
                          Ends {formatDateIN(stu.expiry_date)}
                        </p>
                      </div>
                    </div>
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 whitespace-nowrap shrink-0"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      Remind
                    </a>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
