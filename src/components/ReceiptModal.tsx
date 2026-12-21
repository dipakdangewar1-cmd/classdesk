import { CheckCircle2, MessageCircle, Printer, X } from 'lucide-react';
import type { Institute, Payment, Student } from '../types';
import {
  buildReceiptWhatsAppUrl,
  formatDateIN,
  formatINR,
  getPlanLabel,
} from '../lib/utils';

interface ReceiptModalProps {
  institute: Institute;
  student: Student;
  payment: Payment;
  onClose: () => void;
}

export function ReceiptModal({ institute, student, payment, onClose }: ReceiptModalProps) {
  const waUrl = buildReceiptWhatsAppUrl({
    studentPhone: student.phone,
    studentName: student.name,
    instituteName: institute.name,
    receiptNo: payment.receipt_no,
    planMonths: payment.plan_months,
    amount: payment.amount,
    mode: payment.mode,
    validTill: payment.valid_till,
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="receipt-modal-title"
      onClick={onClose}
    >
      <div
        className="animate-panel w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-2 text-emerald-700">
            <CheckCircle2 className="h-5 w-5" />
            <h3 id="receipt-modal-title" className="text-base font-bold text-slate-900">
              Digital Fee Receipt
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            aria-label="Close receipt"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div id="printable-receipt" className="p-6">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
            <div className="flex items-start justify-between gap-4 border-b border-dashed border-slate-300 pb-4">
              <div>
                <p className="text-xs font-semibold text-blue-700">Official Fee Receipt</p>
                <h4 className="mt-1 text-lg font-bold text-slate-900">{institute.name}</h4>
                <p className="text-xs text-slate-600">
                  {institute.city} · Code: <span className="font-mono font-semibold">{institute.institute_code}</span>
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-500">Receipt No.</p>
                <p className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                  {payment.receipt_no}
                </p>
                <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                  {formatDateIN(payment.paid_at)}
                </p>
              </div>
            </div>

            <dl className="mt-4 space-y-2.5 text-sm">
              <div className="flex items-center justify-between gap-4">
                <dt className="text-slate-500">Student Name</dt>
                <dd className="font-semibold text-slate-900">{student.name}</dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-slate-500">Mobile Number</dt>
                <dd className="font-mono text-slate-900 tabular-nums">{student.phone}</dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-slate-500">Fee Plan</dt>
                <dd className="font-medium text-slate-900">{getPlanLabel(payment.plan_months)}</dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-slate-500">Payment Mode</dt>
                <dd className="font-semibold text-slate-900">{payment.mode}</dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-slate-500">Valid Till</dt>
                <dd className="font-semibold text-emerald-700 tabular-nums">
                  {formatDateIN(payment.valid_till)}
                </dd>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-dashed border-slate-300 pt-3">
                <dt className="font-semibold text-slate-900">Amount Received</dt>
                <dd className="font-mono text-xl font-bold text-slate-900 tabular-nums">
                  {formatINR(payment.amount)}
                </dd>
              </div>
            </dl>
          </div>
          <p className="mt-3 text-center text-xs text-slate-500">
            Generated electronically via ClassDesk · Verified payment record
          </p>
        </div>

        <div className="flex flex-col gap-2.5 border-t border-slate-200 px-6 py-4 sm:flex-row">
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
          >
            <MessageCircle className="h-4 w-4" />
            Send on WhatsApp
          </a>
          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
          >
            <Printer className="h-4 w-4" />
            Print
          </button>
        </div>
      </div>
    </div>
  );
}
