import { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Clock,
  CreditCard,
  IndianRupee,
  LogOut,
  Save,
  ShieldCheck,
} from 'lucide-react';
import type {
  DataSourceMode,
  Institute,
  PaymentRequest,
  PlatformSettings,
} from '../types';
import { PLAN_PRICES_INR } from '../lib/constants';
import {
  approvePaymentRequest,
  loadSuperAdminData,
  savePlatformSettings,
  setInstituteStatus,
} from '../lib/dataStore';
import { formatDateIN, formatINR } from '../lib/utils';
import { BrandMark } from './BrandMark';

interface SuperAdminPanelProps {
  mode: DataSourceMode;
  onLogout: () => void;
  onOpenSetup: () => void;
  onNotify: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}

export function SuperAdminPanel({
  mode,
  onLogout,
  onOpenSetup,
  onNotify,
}: SuperAdminPanelProps) {
  const [institutes, setInstitutes] = useState<Institute[]>([]);
  const [requests, setRequests] = useState<PaymentRequest[]>([]);
  const [settings, setSettings] = useState<PlatformSettings | null>(null);
  const [loading, setLoading] = useState(true);

  const [basicLink, setBasicLink] = useState('');
  const [proLink, setProLink] = useState('');
  const [supportPhone, setSupportPhone] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const data = await loadSuperAdminData(mode);
      setInstitutes(data.institutes);
      setRequests(data.paymentRequests);
      setSettings(data.platformSettings);
      setBasicLink(
        data.platformSettings.razorpay_payment_link_basic ||
          data.platformSettings.razorpay_payment_link ||
          ''
      );
      setProLink(
        data.platformSettings.razorpay_payment_link_pro ||
          data.platformSettings.razorpay_payment_link ||
          ''
      );
      setSupportPhone(data.platformSettings.support_phone || '');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to load admin data', 'error');
    } finally {
      setLoading(false);
    }
  }, [mode, onNotify]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const totalInstitutes = institutes.length;
  const trialInstitutes = institutes.filter((i) => i.status === 'trial').length;
  const paidInstitutes = institutes.filter((i) => i.status === 'active').length;
  const mrr = institutes
    .filter((i) => i.status === 'active')
    .reduce((sum, i) => sum + PLAN_PRICES_INR[i.plan], 0);

  const handleToggleStatus = async (inst: Institute) => {
    const nextStatus = inst.status === 'active' ? 'inactive' : 'active';
    try {
      await setInstituteStatus(mode, inst.id, nextStatus);
      await refresh();
      onNotify(`${inst.name} marked ${nextStatus}`, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to update status', 'error');
    }
  };

  const handleApproveRequest = async (req: PaymentRequest) => {
    try {
      await approvePaymentRequest(mode, req);
      await refresh();
      onNotify(`Approved ${req.institute_name} (${req.plan.toUpperCase()} active)`, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to approve request', 'error');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await savePlatformSettings(mode, {
        razorpay_payment_link: basicLink || proLink,
        razorpay_payment_link_basic: basicLink,
        razorpay_payment_link_pro: proLink,
        support_phone: supportPhone,
      });
      await refresh();
      onNotify('Payment link settings saved', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to save settings', 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  const pendingRequests = requests.filter((r) => r.status === 'pending');

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <BrandMark size="sm" />
            <span className="h-5 w-px bg-slate-200" aria-hidden="true" />
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700">
              <ShieldCheck className="h-4 w-4 text-blue-700" />
              Super Admin Panel
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenSetup}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Database Setup
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
        {/* 4 KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-slate-600">Total Institutes Joined</p>
              <Building2 className="h-4 w-4 text-slate-500" />
            </div>
            <p className="mt-3 font-mono text-2xl font-bold text-slate-900 tabular-nums">
              {loading ? '—' : totalInstitutes}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-slate-600">Active Trial Institutes</p>
              <Clock className="h-4 w-4 text-amber-600" />
            </div>
            <p className="mt-3 font-mono text-2xl font-bold text-slate-900 tabular-nums">
              {loading ? '—' : trialInstitutes}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-slate-600">Paid Institutes</p>
              <CheckCircle2 className="h-4 w-4 text-emerald-700" />
            </div>
            <p className="mt-3 font-mono text-2xl font-bold text-slate-900 tabular-nums">
              {loading ? '—' : paidInstitutes}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-slate-600">Monthly Recurring Revenue</p>
              <IndianRupee className="h-4 w-4 text-blue-700" />
            </div>
            <p className="mt-3 font-mono text-2xl font-bold text-blue-700 tabular-nums">
              {loading ? '—' : formatINR(mrr)}
            </p>
          </div>
        </div>

        {/* Payment Requests Queue + Razorpay Settings */}
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-slate-900">Payment Requests Queue</h2>
                <p className="text-xs text-slate-500">
                  Institutes that clicked “I Have Paid” awaiting 1-click activation.
                </p>
              </div>
              <span className="font-mono text-xs font-bold text-amber-700 tabular-nums">
                {pendingRequests.length} pending
              </span>
            </div>

            {pendingRequests.length === 0 ? (
              <p className="py-10 text-center text-xs text-slate-500">
                No pending payment confirmations right now.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-slate-100">
                {pendingRequests.map((req) => (
                  <li key={req.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {req.institute_name}{' '}
                        <span className="font-mono text-xs font-normal text-slate-500">
                          ({req.institute_code})
                        </span>
                      </p>
                      <p className="text-xs text-slate-600 tabular-nums">
                        <span className="capitalize font-semibold">{req.plan}</span> ·{' '}
                        {formatINR(req.amount)} · {formatDateIN(req.created_at)}
                      </p>
                      {req.note && <p className="mt-0.5 text-xs text-slate-500">{req.note}</p>}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleApproveRequest(req)}
                      className="rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 whitespace-nowrap"
                    >
                      Approve &amp; Activate
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <form
            onSubmit={handleSaveSettings}
            className="rounded-xl border border-slate-200 bg-white p-6 space-y-4 lg:col-span-5"
          >
            <div className="flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-blue-700" />
              <h2 className="text-base font-bold text-slate-900">Payment Settings</h2>
            </div>
            <p className="text-xs text-slate-500">
              Saved in <span className="font-mono">platform_settings</span> and shown to institutes inside Subscription &amp; Settings.
            </p>
            <div>
              <label htmlFor="rzp-basic" className="block text-xs font-semibold text-slate-700">
                Basic Plan Razorpay Link (₹499/mo)
              </label>
              <input
                id="rzp-basic"
                type="url"
                value={basicLink}
                onChange={(e) => setBasicLink(e.target.value)}
                placeholder="https://rzp.io/l/classdesk-basic-499"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs focus:border-blue-700 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="rzp-pro" className="block text-xs font-semibold text-slate-700">
                Pro Plan Razorpay Link (₹999/mo)
              </label>
              <input
                id="rzp-pro"
                type="url"
                value={proLink}
                onChange={(e) => setProLink(e.target.value)}
                placeholder="https://rzp.io/l/classdesk-pro-999"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs focus:border-blue-700 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="sup-phone" className="block text-xs font-semibold text-slate-700">
                Support Phone
              </label>
              <input
                id="sup-phone"
                value={supportPhone}
                onChange={(e) => setSupportPhone(e.target.value)}
                placeholder="9823001122"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs focus:border-blue-700 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={savingSettings}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {savingSettings ? 'Saving...' : 'Save Payment Links'}
            </button>
            {settings?.updated_at && (
              <p className="text-[11px] text-slate-400">
                Last updated {formatDateIN(settings.updated_at)}
              </p>
            )}
          </form>
        </div>

        {/* Institutes Table */}
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-6 py-4">
            <h2 className="text-base font-bold text-slate-900">All Institutes</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="px-6 py-3">Institute</th>
                  <th className="px-4 py-3">City</th>
                  <th className="px-4 py-3">Owner Phone</th>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Plan</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {institutes.map((inst) => (
                  <tr key={inst.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3">
                      <p className="font-semibold text-slate-900">{inst.name}</p>
                      <p className="text-xs text-slate-500">{inst.owner_name} · {inst.owner_email}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">{inst.city}</td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-700 tabular-nums">
                      {inst.phone}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-800">
                      {inst.institute_code}
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold capitalize text-slate-800">
                      {inst.plan} ({formatINR(PLAN_PRICES_INR[inst.plan])})
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-md border px-2 py-0.5 text-xs font-semibold capitalize ${
                          inst.status === 'active'
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                            : inst.status === 'trial'
                              ? 'border-amber-200 bg-amber-50 text-amber-800'
                              : 'border-red-200 bg-red-50 text-red-800'
                        }`}
                      >
                        {inst.status}
                      </span>
                    </td>
                    <td className="px-6 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(inst)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                          inst.status === 'active'
                            ? 'border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                            : 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                        }`}
                      >
                        {inst.status === 'active' ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
