import { useMemo, useState } from 'react';
import { CheckCircle2, IndianRupee, MessageCircle, X } from 'lucide-react';
import type {
  DataSourceMode,
  FeePlanMonths,
  Institute,
  Payment,
  PaymentMode,
  Student,
} from '../../types';
import { recordStudentPayment } from '../../lib/dataStore';
import {
  buildFeeReminderWhatsAppUrl,
  daysRemaining,
  formatDateIN,
  formatINR,
  getFeeAmountForPlan,
  getPlanLabel,
  getStudentStatus,
} from '../../lib/utils';
import { Avatar } from '../Avatar';

interface FeesTabProps {
  mode: DataSourceMode;
  institute: Institute;
  students: Student[];
  onRefresh: () => Promise<void>;
  onReceiptGenerated: (payload: { student: Student; payment: Payment }) => void;
  onNotify: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}

export function FeesTab({
  mode,
  institute,
  students,
  onRefresh,
  onReceiptGenerated,
  onNotify,
}: FeesTabProps) {
  const [payingStudent, setPayingStudent] = useState<Student | null>(null);
  const [planMonths, setPlanMonths] = useState<FeePlanMonths>(1);
  const [amount, setAmount] = useState<string>('1500');
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('UPI');
  const [saving, setSaving] = useState(false);

  const dueStudents = useMemo(() => {
    return students
      .filter((s) => {
        const status = getStudentStatus(s.expiry_date, s.initial_fee_status);
        return status === 'due_today' || status === 'expired';
      })
      .sort((a, b) => daysRemaining(a.expiry_date) - daysRemaining(b.expiry_date));
  }, [students]);

  const totalPending = dueStudents.reduce((sum, s) => sum + Number(s.fee_amount || 0), 0);

  const openPayModal = (stu: Student) => {
    setPayingStudent(stu);
    setPlanMonths(stu.plan_months);
    setAmount(String(getFeeAmountForPlan(institute.fee_plans, stu.plan_months)));
    setPaymentMode('UPI');
  };

  const handlePlanChange = (m: FeePlanMonths) => {
    setPlanMonths(m);
    setAmount(String(getFeeAmountForPlan(institute.fee_plans, m)));
  };

  const handleConfirmPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingStudent) return;
    setSaving(true);
    try {
      const { payment, updatedStudent } = await recordStudentPayment(mode, {
        instituteId: institute.id,
        student: payingStudent,
        planMonths,
        amount: Number(amount),
        paymentMode,
      });
      await onRefresh();
      setPayingStudent(null);
      onReceiptGenerated({ student: updatedStudent, payment });
      onNotify(`Receipt ${payment.receipt_no} generated!`, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to save payment', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-6 py-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">Due Today &amp; Overdue Fees</h2>
          <p className="text-xs text-slate-500">
            Send free WhatsApp reminders or mark fees paid to generate instant digital receipts.
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs text-slate-500">Pending Total</p>
          <p className="font-mono text-xl font-bold text-red-700 tabular-nums">
            {formatINR(totalPending)}
          </p>
        </div>
      </div>

      {dueStudents.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-16 text-center">
          <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-600" />
          <p className="mt-3 text-base font-bold text-slate-900">All student fees are up to date</p>
          <p className="mt-1 text-xs text-slate-500">
            Zero overdue balances right now. Check Overview for renewals coming up in the next 7 days.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {dueStudents.map((stu) => {
            const left = daysRemaining(stu.expiry_date);
            const isToday = left === 0;
            const waUrl = buildFeeReminderWhatsAppUrl({
              studentPhone: stu.phone,
              studentName: stu.name,
              instituteName: institute.name,
              planMonths: stu.plan_months,
              dueDate: stu.expiry_date,
              amount: stu.fee_amount,
            });
            return (
              <div
                key={stu.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar name={stu.name} src={stu.photo_url} size="md" />
                    <div className="min-w-0">
                      <p className="truncate text-base font-bold text-slate-900">{stu.name}</p>
                      <p className="font-mono text-xs text-slate-500 tabular-nums">{stu.phone}</p>
                      <p className="mt-0.5 text-xs text-slate-600 tabular-nums">
                        {getPlanLabel(stu.plan_months)} · Due {formatDateIN(stu.expiry_date)}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono text-lg font-bold text-slate-900 tabular-nums">
                      {formatINR(stu.fee_amount)}
                    </p>
                    <span
                      className={`mt-1 inline-block rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                        isToday
                          ? 'border-amber-200 bg-amber-50 text-amber-800'
                          : 'border-red-200 bg-red-50 text-red-800'
                      }`}
                    >
                      {isToday ? 'Due Today' : `${Math.abs(left)}d Overdue`}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row">
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 whitespace-nowrap"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    Send WhatsApp Reminder
                  </a>
                  <button
                    type="button"
                    onClick={() => openPayModal(stu)}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap"
                  >
                    <IndianRupee className="h-3.5 w-3.5" />
                    Mark Paid
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Mark Paid Modal */}
      {payingStudent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="mark-paid-title"
          onClick={() => setPayingStudent(null)}
        >
          <div
            className="animate-panel w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h3 id="mark-paid-title" className="text-base font-bold text-slate-900">
                  Confirm Fee Payment
                </h3>
                <p className="text-xs text-slate-500">{payingStudent.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setPayingStudent(null)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                aria-label="Close payment modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmPayment} className="space-y-4 p-6">
              <div>
                <label htmlFor="pay-plan" className="block text-xs font-semibold text-slate-700">
                  Select Plan
                </label>
                <select
                  id="pay-plan"
                  value={planMonths}
                  onChange={(e) => handlePlanChange(Number(e.target.value) as FeePlanMonths)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                >
                  <option value={1}>1 Month ({formatINR(institute.fee_plans.months_1)})</option>
                  <option value={3}>3 Months ({formatINR(institute.fee_plans.months_3)})</option>
                  <option value={6}>6 Months ({formatINR(institute.fee_plans.months_6)})</option>
                </select>
              </div>

              <div>
                <label htmlFor="pay-amount" className="block text-xs font-semibold text-slate-700">
                  Amount Received (₹)
                </label>
                <input
                  id="pay-amount"
                  type="number"
                  required
                  min={1}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 font-mono text-base font-bold tabular-nums focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                />
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-700">Payment Mode</p>
                <div className="mt-1.5 grid grid-cols-3 gap-2">
                  {(['UPI', 'Cash', 'Card'] as PaymentMode[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPaymentMode(m)}
                      className={`rounded-lg border py-2.5 text-sm font-semibold transition-colors ${
                        paymentMode === m
                          ? 'border-blue-700 bg-blue-50 text-blue-800'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="mt-2 w-full rounded-lg bg-emerald-700 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 disabled:opacity-60"
              >
                {saving ? 'Saving Payment...' : 'Confirm Payment & Generate Receipt'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
