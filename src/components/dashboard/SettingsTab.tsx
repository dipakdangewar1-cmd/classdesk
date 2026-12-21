import { useState } from 'react';
import {
  CheckCircle2,
  Database,
  ExternalLink,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  BatchSchedule,
  DataSourceMode,
  Institute,
  PaymentRequest,
  PlanTier,
  PlatformSettings,
} from '../../types';
import { PLAN_PRICES_INR } from '../../lib/constants';
import {
  clearDemoDataForInstitute,
  loadDemoDataForInstitute,
  submitPaymentRequest,
  updateInstituteFeePlans,
} from '../../lib/dataStore';
import { formatDateIN, formatINR } from '../../lib/utils';

interface SettingsTabProps {
  mode: DataSourceMode;
  institute: Institute;
  batchSchedules: BatchSchedule[];
  paymentRequests: PaymentRequest[];
  platformSettings: PlatformSettings;
  onRefresh: () => Promise<void>;
  onOpenSetup: () => void;
  onNotify: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}

export function SettingsTab({
  mode,
  institute,
  batchSchedules,
  paymentRequests,
  platformSettings,
  onRefresh,
  onOpenSetup,
  onNotify,
}: SettingsTabProps) {
  const [m1, setM1] = useState(String(institute.fee_plans.months_1));
  const [m3, setM3] = useState(String(institute.fee_plans.months_3));
  const [m6, setM6] = useState(String(institute.fee_plans.months_6));
  const [savingPlans, setSavingPlans] = useState(false);

  const [selectedPlan, setSelectedPlan] = useState<PlanTier>(institute.plan);
  const [paymentNote, setPaymentNote] = useState('');
  const [submittingReq, setSubmittingReq] = useState(false);
  const [loadingDemo, setLoadingDemo] = useState(false);
  const [clearingDemo, setClearingDemo] = useState(false);

  const handleSavePlans = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPlans(true);
    try {
      await updateInstituteFeePlans(mode, institute.id, {
        months_1: Number(m1) || 1500,
        months_3: Number(m3) || 4200,
        months_6: Number(m6) || 8000,
      });
      await onRefresh();
      onNotify('Fee plan prices updated', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to save fee plans', 'error');
    } finally {
      setSavingPlans(false);
    }
  };

  const razorpayLink =
    selectedPlan === 'pro'
      ? platformSettings.razorpay_payment_link_pro || platformSettings.razorpay_payment_link
      : platformSettings.razorpay_payment_link_basic || platformSettings.razorpay_payment_link;

  const handleSubmitPaid = async () => {
    setSubmittingReq(true);
    try {
      await submitPaymentRequest(
        mode,
        institute,
        selectedPlan,
        paymentNote || `Paid ${formatINR(PLAN_PRICES_INR[selectedPlan])} via Razorpay link`
      );
      setPaymentNote('');
      await onRefresh();
      onNotify('Payment confirmation submitted! Super Admin will approve shortly.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not submit request', 'error');
    } finally {
      setSubmittingReq(false);
    }
  };

  const handleLoadDemo = async () => {
    setLoadingDemo(true);
    try {
      await loadDemoDataForInstitute(mode, institute, batchSchedules);
      await onRefresh();
      onNotify('Loaded 15 Indian students, 2 teachers, and 6 months of payment history!', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to load demo data', 'error');
    } finally {
      setLoadingDemo(false);
    }
  };

  const handleClearDemo = async () => {
    setClearingDemo(true);
    try {
      await clearDemoDataForInstitute(mode, institute.id);
      await onRefresh();
      onNotify('All demo records wiped cleanly', 'info');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to clear demo data', 'error');
    } finally {
      setClearingDemo(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left column: Fee Plans & Demo Controls */}
      <div className="space-y-6 lg:col-span-7">
        {/* Custom Fee Plan Prices */}
        <form
          onSubmit={handleSavePlans}
          className="rounded-xl border border-slate-200 bg-white p-6 space-y-4"
        >
          <div>
            <h2 className="text-base font-bold text-slate-900">Custom Fee Plan Prices</h2>
            <p className="text-xs text-slate-500">
              Used automatically when adding students or marking fee payments.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="fp-1" className="block text-xs font-semibold text-slate-700">
                1 Month (₹)
              </label>
              <input
                id="fp-1"
                type="number"
                required
                min={1}
                value={m1}
                onChange={(e) => setM1(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm font-semibold tabular-nums focus:border-blue-700 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="fp-3" className="block text-xs font-semibold text-slate-700">
                3 Months (₹)
              </label>
              <input
                id="fp-3"
                type="number"
                required
                min={1}
                value={m3}
                onChange={(e) => setM3(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm font-semibold tabular-nums focus:border-blue-700 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="fp-6" className="block text-xs font-semibold text-slate-700">
                6 Months (₹)
              </label>
              <input
                id="fp-6"
                type="number"
                required
                min={1}
                value={m6}
                onChange={(e) => setM6(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm font-semibold tabular-nums focus:border-blue-700 focus:outline-none"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={savingPlans}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {savingPlans ? 'Saving...' : 'Save Fee Prices'}
          </button>
        </form>

        {/* Demo Mode Controls */}
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-base font-bold text-slate-900">Demo Mode Controls</h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-500">
            Load 15 realistic Indian students, 2 teachers, attendance logs, and 6 months of
            payment history in one click for live client pitches. Clear all demo rows cleanly
            before handing over.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleLoadDemo}
              disabled={loadingDemo}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-800 disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" />
              {loadingDemo ? 'Loading Demo Data...' : 'Load Demo Data'}
            </button>
            <button
              type="button"
              onClick={handleClearDemo}
              disabled={clearingDemo}
              className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700 transition-colors hover:bg-red-100 disabled:opacity-60"
            >
              <Trash2 className="h-4 w-4" />
              {clearingDemo ? 'Clearing...' : 'Clear Demo Data'}
            </button>
          </div>
        </div>

        {/* Database Setup Link */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-3">
            <Database className="h-5 w-5 text-blue-700" />
            <div>
              <p className="text-sm font-bold text-slate-900">
                Database: {mode === 'supabase' ? 'Live Supabase Connected' : 'Local Interactive Preview'}
              </p>
              <p className="text-xs text-slate-500">
                View SQL schema script or update Supabase credentials anytime.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenSetup}
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
          >
            Database Settings
          </button>
        </div>
      </div>

      {/* Right column: Subscription Card */}
      <div className="lg:col-span-5 space-y-6">
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-blue-700">ClassDesk Subscription</p>
              <h2 className="mt-1 text-xl font-extrabold text-slate-900 capitalize">
                {institute.plan} Plan
              </h2>
            </div>
            <span
              className={`rounded-md border px-2.5 py-1 text-xs font-semibold capitalize ${
                institute.status === 'active'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : institute.status === 'trial'
                    ? 'border-amber-200 bg-amber-50 text-amber-800'
                    : 'border-red-200 bg-red-50 text-red-800'
              }`}
            >
              {institute.status}
            </span>
          </div>

          <p className="mt-2 text-xs text-slate-500 tabular-nums">
            {institute.status === 'trial'
              ? `14-day free trial ends ${formatDateIN(institute.trial_ends_at)}`
              : `Active subscription · ${formatINR(PLAN_PRICES_INR[institute.plan])}/month`}
          </p>

          <div className="mt-5">
            <p className="text-xs font-semibold text-slate-700">Select Plan to Pay</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {(['basic', 'pro'] as PlanTier[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setSelectedPlan(p)}
                  className={`rounded-lg border px-3 py-2.5 text-left transition-colors ${
                    selectedPlan === p
                      ? 'border-blue-700 bg-blue-50 text-blue-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <p className="text-xs font-bold capitalize">{p}</p>
                  <p className="font-mono text-sm font-bold tabular-nums">
                    {formatINR(PLAN_PRICES_INR[p])}/mo
                  </p>
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4">
            <label htmlFor="upi-ref" className="block text-xs font-semibold text-slate-700">
              UTR / Payment Reference (Optional)
            </label>
            <input
              id="upi-ref"
              value={paymentNote}
              onChange={(e) => setPaymentNote(e.target.value)}
              placeholder="e.g. PhonePe ref #43528199"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
            />
          </div>

          <div className="mt-5 flex flex-col gap-2.5">
            {razorpayLink ? (
              <a
                href={razorpayLink}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-700 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-800"
              >
                Pay {formatINR(PLAN_PRICES_INR[selectedPlan])}
                <ExternalLink className="h-4 w-4" />
              </a>
            ) : (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                Super Admin has not added a Razorpay payment link yet.
              </div>
            )}

            <button
              type="button"
              onClick={handleSubmitPaid}
              disabled={submittingReq}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-emerald-700 bg-emerald-50 py-2.5 text-sm font-semibold text-emerald-800 transition-colors hover:bg-emerald-100 disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4" />
              {submittingReq ? 'Submitting...' : 'I Have Paid'}
            </button>
          </div>
        </div>

        {paymentRequests.length > 0 && (
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-bold text-slate-900">Payment Requests</h3>
            <ul className="mt-3 divide-y divide-slate-100 text-xs">
              {paymentRequests.slice(0, 5).map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div>
                    <p className="font-semibold text-slate-900 capitalize">
                      {r.plan} · {formatINR(r.amount)}
                    </p>
                    <p className="text-slate-500">{formatDateIN(r.created_at)}</p>
                  </div>
                  <span
                    className={`rounded-md border px-2 py-0.5 font-semibold capitalize ${
                      r.status === 'approved'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : 'border-amber-200 bg-amber-50 text-amber-800'
                    }`}
                  >
                    {r.status}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
