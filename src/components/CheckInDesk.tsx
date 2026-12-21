import { useEffect, useState } from 'react';
import {
  AlertOctagon,
  ArrowLeft,
  CheckCircle2,
  Delete,
  UserX,
} from 'lucide-react';
import type { CheckInResult, DataSourceMode, Institute } from '../types';
import { kioskCheckInByPhone } from '../lib/dataStore';
import { formatDateIN, formatINR } from '../lib/utils';
import { Avatar } from './Avatar';
import { BrandMark } from './BrandMark';

interface CheckInDeskProps {
  mode: DataSourceMode;
  institute: Institute;
  onExit: () => void;
}

export function CheckInDesk({ mode, institute, onExit }: CheckInDeskProps) {
  const [phone, setPhone] = useState('');
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<CheckInResult | null>(null);

  useEffect(() => {
    if (!result) return;
    const timer = window.setTimeout(() => {
      setResult(null);
      setPhone('');
    }, 5500);
    return () => window.clearTimeout(timer);
  }, [result]);

  const handleDigit = (d: string) => {
    if (phone.length < 10) setPhone((prev) => prev + d);
  };

  const handleBackspace = () => {
    setPhone((prev) => prev.slice(0, -1));
  };

  const handleCheckIn = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (phone.length !== 10 || checking) return;
    setChecking(true);
    try {
      const res = await kioskCheckInByPhone(mode, institute, phone);
      setResult(res);
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#0F172A] text-white flex flex-col">
      {/* Top Bar */}
      <header className="flex items-center justify-between gap-4 border-b border-slate-800 px-5 py-4">
        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800/80 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </button>

        <div className="text-center">
          <p className="font-display text-sm font-bold text-white">{institute.name}</p>
          <p className="text-[11px] text-slate-400">
            Reception Check-in Desk · Code {institute.institute_code}
          </p>
        </div>

        <BrandMark size="sm" dark className="hidden sm:inline-flex" />
      </header>

      {/* Main Kiosk Input */}
      <main className="flex flex-1 items-center justify-center p-6">
        <div className="w-full max-w-md space-y-6 text-center">
          <div>
            <p className="text-xs font-semibold text-blue-300">Student Arrival Check-in</p>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-white">
              Enter your 10-digit mobile number
            </h1>
            {mode === 'preview' && (
              <p className="mt-2 text-xs text-slate-400">
                Preview tip: try <span className="font-mono text-emerald-300">9823010101</span> (Active) or{' '}
                <span className="font-mono text-red-300">9823010106</span> (Overdue)
              </p>
            )}
          </div>

          <form onSubmit={handleCheckIn} className="space-y-5">
            <input
              type="tel"
              inputMode="numeric"
              maxLength={10}
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
              placeholder="98230 10101"
              aria-label="10-digit phone number"
              className="w-full rounded-xl border border-slate-700 bg-slate-900 py-4 text-center font-mono text-3xl font-bold tracking-widest text-white placeholder:text-slate-600 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 tabular-nums"
            />

            {/* Tablet-friendly Numeric Keypad */}
            <div className="grid grid-cols-3 gap-2.5">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => handleDigit(d)}
                  className="h-14 rounded-xl border border-slate-800 bg-slate-800/80 font-mono text-2xl font-bold text-white transition-colors hover:bg-slate-700 active:scale-[0.98]"
                >
                  {d}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setPhone('')}
                className="h-14 rounded-xl border border-slate-800 bg-slate-900 text-xs font-semibold text-slate-300 hover:bg-slate-800"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => handleDigit('0')}
                className="h-14 rounded-xl border border-slate-800 bg-slate-800/80 font-mono text-2xl font-bold text-white transition-colors hover:bg-slate-700 active:scale-[0.98]"
              >
                0
              </button>
              <button
                type="button"
                onClick={handleBackspace}
                aria-label="Backspace"
                className="flex h-14 items-center justify-center rounded-xl border border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800"
              >
                <Delete className="h-6 w-6" />
              </button>
            </div>

            <button
              type="submit"
              disabled={phone.length !== 10 || checking}
              className="h-14 w-full rounded-xl bg-blue-600 text-base font-bold text-white transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {checking ? 'Checking...' : 'Check In'}
            </button>
          </form>
        </div>
      </main>

      {/* FULL-SCREEN OVERLAY RESULTS */}
      {result && !result.found && (
        <div
          onClick={() => {
            setResult(null);
            setPhone('');
          }}
          className="fixed inset-0 z-50 flex cursor-pointer flex-col items-center justify-center bg-slate-900 p-8 text-center text-white"
        >
          <UserX className="h-20 w-20 text-amber-400" />
          <h2 className="mt-5 text-4xl font-extrabold">Number Not Found</h2>
          <p className="mt-3 max-w-md text-lg text-slate-300">
            No student is registered with <span className="font-mono font-bold text-white">{phone}</span>. Please check with the reception desk.
          </p>
          <p className="mt-8 text-xs text-slate-400">Tap anywhere to dismiss</p>
        </div>
      )}

      {result && result.found && result.student && result.status === 'active' && (
        <div
          onClick={() => {
            setResult(null);
            setPhone('');
          }}
          className="fixed inset-0 z-50 flex cursor-pointer flex-col items-center justify-center bg-emerald-600 p-8 text-center text-white"
        >
          <Avatar
            name={result.student.name}
            src={result.student.photo_url}
            size="xl"
            className="h-32 w-32 border-4 border-white/80 text-4xl shadow-2xl"
          />
          <div className="mt-6 inline-flex items-center gap-2 rounded-full bg-white/20 px-4 py-1.5 text-sm font-bold">
            <CheckCircle2 className="h-5 w-5" />
            {result.alreadyCheckedIn ? 'Already Checked In Today' : 'Attendance Marked'}
          </div>
          <h2 className="mt-4 text-4xl font-extrabold sm:text-5xl">
            Welcome, {result.student.name}!
          </h2>
          <p className="mt-4 font-mono text-6xl font-extrabold tabular-nums">
            {result.daysLeft} <span className="font-display text-2xl font-semibold">Days Left</span>
          </p>
          <p className="mt-2 text-sm text-emerald-100 tabular-nums">
            Fee cycle valid till {formatDateIN(result.student.expiry_date)}
          </p>
          <p className="mt-10 text-xs text-emerald-100/80">Tap anywhere for next student</p>
        </div>
      )}

      {result && result.found && result.student && result.status !== 'active' && (
        <div
          onClick={() => {
            setResult(null);
            setPhone('');
          }}
          className="fixed inset-0 z-50 flex cursor-pointer flex-col items-center justify-center bg-red-600 p-8 text-center text-white"
        >
          <Avatar
            name={result.student.name}
            src={result.student.photo_url}
            size="xl"
            className="h-28 w-28 border-4 border-white/80 text-3xl shadow-2xl"
          />
          <AlertOctagon className="mt-5 h-12 w-12 text-white" />
          <h2 className="mt-3 text-4xl font-extrabold sm:text-5xl">Fee Overdue!</h2>
          <p className="mt-3 max-w-lg text-2xl font-bold">
            Please pay <span className="font-mono">{formatINR(result.student.fee_amount)}</span> at the desk.
          </p>
          <p className="mt-3 text-sm text-red-100 tabular-nums">
            {result.student.name} · Expired on {formatDateIN(result.student.expiry_date)}
          </p>
          <p className="mt-10 text-xs text-red-100/80">Tap anywhere for next student</p>
        </div>
      )}
    </div>
  );
}
