import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Payment } from '../../types';
import { formatDateIN, formatINR, formatMonthShort, getMonthKeysLast6 } from '../../lib/utils';

interface ReportsTabProps {
  payments: Payment[];
}

const MODE_COLORS = {
  UPI: '#1D4ED8',
  Cash: '#059669',
  Card: '#D97706',
};

export function ReportsTab({ payments }: ReportsTabProps) {
  const monthKeys = getMonthKeysLast6();
  const monthlyRows = monthKeys.map((key) => {
    const rows = payments.filter((p) => p.paid_at.slice(0, 7) === key);
    const upi = rows.filter((p) => p.mode === 'UPI').reduce((s, p) => s + Number(p.amount), 0);
    const cash = rows.filter((p) => p.mode === 'Cash').reduce((s, p) => s + Number(p.amount), 0);
    const card = rows.filter((p) => p.mode === 'Card').reduce((s, p) => s + Number(p.amount), 0);
    return {
      key,
      month: formatMonthShort(key),
      count: rows.length,
      upi,
      cash,
      card,
      total: upi + cash + card,
    };
  });

  const totalUpi = payments.filter((p) => p.mode === 'UPI').reduce((s, p) => s + Number(p.amount), 0);
  const totalCash = payments.filter((p) => p.mode === 'Cash').reduce((s, p) => s + Number(p.amount), 0);
  const totalCard = payments.filter((p) => p.mode === 'Card').reduce((s, p) => s + Number(p.amount), 0);
  const grandTotal = totalUpi + totalCash + totalCard;

  const pieData = [
    { name: 'UPI', value: totalUpi },
    { name: 'Cash', value: totalCash },
    { name: 'Card', value: totalCard },
  ].filter((d) => d.value > 0);

  return (
    <div className="space-y-6">
      {/* Mode Breakdown Summary */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold text-slate-500">Total Collected</p>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {formatINR(grandTotal)}
          </p>
          <p className="mt-1 text-xs text-slate-500">{payments.length} receipts</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold text-blue-700">UPI Collections</p>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {formatINR(totalUpi)}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {grandTotal ? `${Math.round((totalUpi / grandTotal) * 100)}% share` : '0% share'}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold text-emerald-700">Cash Collections</p>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {formatINR(totalCash)}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {grandTotal ? `${Math.round((totalCash / grandTotal) * 100)}% share` : '0% share'}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold text-amber-700">Card Collections</p>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {formatINR(totalCard)}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {grandTotal ? `${Math.round((totalCard / grandTotal) * 100)}% share` : '0% share'}
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-8">
          <h2 className="text-base font-bold text-slate-900">Month-wise Income by Mode</h2>
          <p className="text-xs text-slate-500">Stacked breakdown across UPI, Cash, and Card</p>
          <div className="mt-5 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyRows}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: '#64748B', fontSize: 12 }} axisLine={{ stroke: '#E2E8F0' }} tickLine={false} />
                <YAxis tick={{ fill: '#64748B', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v: number) => `₹${Math.round(v / 1000)}k`} />
                <Tooltip
                  contentStyle={{ borderRadius: '8px', border: '1px solid #E2E8F0', fontSize: '12px' }}
                  formatter={(v, name) => [formatINR(Number(v ?? 0)), String(name).toUpperCase()]}
                />
                <Bar dataKey="upi" stackId="a" fill={MODE_COLORS.UPI} radius={[0, 0, 0, 0]} maxBarSize={44} />
                <Bar dataKey="cash" stackId="a" fill={MODE_COLORS.Cash} radius={[0, 0, 0, 0]} maxBarSize={44} />
                <Bar dataKey="card" stackId="a" fill={MODE_COLORS.Card} radius={[6, 6, 0, 0]} maxBarSize={44} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-4">
          <h2 className="text-base font-bold text-slate-900">Payment Mode Split</h2>
          <p className="text-xs text-slate-500">All-time recorded receipts</p>
          {pieData.length === 0 ? (
            <div className="flex h-64 items-center justify-center text-xs text-slate-500">
              No payment data yet
            </div>
          ) : (
            <div className="mt-3 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={86}
                    paddingAngle={3}
                  >
                    {pieData.map((entry) => (
                      <Cell
                        key={entry.name}
                        fill={MODE_COLORS[entry.name as keyof typeof MODE_COLORS]}
                      />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => formatINR(Number(v ?? 0))} />
                </PieChart>
              </ResponsiveContainer>
              <div className="mt-2 flex items-center justify-center gap-4 text-xs font-medium text-slate-700">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-blue-700" /> UPI
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-emerald-600" /> Cash
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-amber-600" /> Card
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Month-wise Income Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-bold text-slate-900">Month-wise Income Ledger</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="px-6 py-3">Month</th>
                <th className="px-4 py-3 text-right">Receipts</th>
                <th className="px-4 py-3 text-right">UPI</th>
                <th className="px-4 py-3 text-right">Cash</th>
                <th className="px-4 py-3 text-right">Card</th>
                <th className="px-6 py-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {[...monthlyRows].reverse().map((r) => (
                <tr key={r.key} className="hover:bg-slate-50">
                  <td className="px-6 py-3 font-semibold text-slate-900">{r.month}</td>
                  <td className="px-4 py-3 text-right font-mono text-xs text-slate-600 tabular-nums">{r.count}</td>
                  <td className="px-4 py-3 text-right font-mono text-xs text-blue-700 tabular-nums">{formatINR(r.upi)}</td>
                  <td className="px-4 py-3 text-right font-mono text-xs text-emerald-700 tabular-nums">{formatINR(r.cash)}</td>
                  <td className="px-4 py-3 text-right font-mono text-xs text-amber-700 tabular-nums">{formatINR(r.card)}</td>
                  <td className="px-6 py-3 text-right font-mono font-bold text-slate-900 tabular-nums">{formatINR(r.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Payments List */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-bold text-slate-900">Recent Payment Receipts</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="px-6 py-3">Receipt No</th>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Mode</th>
                <th className="px-6 py-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payments.slice(0, 12).map((p) => (
                <tr key={p.id}>
                  <td className="px-6 py-3 font-mono text-xs font-semibold text-slate-800">{p.receipt_no}</td>
                  <td className="px-4 py-3 text-slate-900">{p.student_name}</td>
                  <td className="px-4 py-3 text-xs text-slate-500 tabular-nums">{formatDateIN(p.paid_at)}</td>
                  <td className="px-4 py-3 text-xs font-semibold text-slate-700">{p.mode}</td>
                  <td className="px-6 py-3 text-right font-mono font-semibold text-slate-900 tabular-nums">{formatINR(p.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
