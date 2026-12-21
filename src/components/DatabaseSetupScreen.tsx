import { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Database,
  ExternalLink,
  RefreshCw,
  ArrowRight,
  AlertTriangle,
  KeyRound,
} from 'lucide-react';
import type { TableCheckResult } from '../types';
import { REQUIRED_TABLES, STORAGE_BUCKET } from '../lib/constants';
import { SUPABASE_SETUP_SQL } from '../lib/schemaSql';
import {
  getSavedSupabaseCredentials,
  getSupabaseSqlEditorUrl,
  saveSupabaseCredentials,
} from '../lib/supabase';
import { BrandMark } from './BrandMark';
import { PWAInstallButton } from './PWAInstallButton';

interface DatabaseSetupScreenProps {
  checkResult: TableCheckResult;
  checking: boolean;
  onRecheck: () => Promise<void>;
  onContinuePreview: () => void;
  onBackToApp?: () => void;
}

export function DatabaseSetupScreen({
  checkResult,
  checking,
  onRecheck,
  onContinuePreview,
  onBackToApp,
}: DatabaseSetupScreenProps) {
  const initialCreds = getSavedSupabaseCredentials();
  const [url, setUrl] = useState(initialCreds.url);
  const [anonKey, setAnonKey] = useState(initialCreds.anonKey);
  const [copied, setCopied] = useState(false);
  const [savingCreds, setSavingCreds] = useState(false);
  const [credError, setCredError] = useState<string | null>(null);

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(SUPABASE_SETUP_SQL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = SUPABASE_SETUP_SQL;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    }
  };

  const handleSaveAndCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    setCredError(null);
    setSavingCreds(true);
    try {
      saveSupabaseCredentials(url, anonKey);
      await onRecheck();
    } catch (err) {
      setCredError(err instanceof Error ? err.message : 'Invalid Supabase credentials.');
    } finally {
      setSavingCreds(false);
    }
  };

  const sqlEditorUrl = getSupabaseSqlEditorUrl(url || initialCreds.url);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
          <BrandMark />
          <div className="flex items-center gap-3 shrink-0">
            <PWAInstallButton />
            {onBackToApp && (
              <button
                type="button"
                onClick={onBackToApp}
                className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                Back to App
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-14">
        <div className="grid gap-8 lg:grid-cols-12">
          {/* Left Column: Setup Guide & Credentials */}
          <div className="lg:col-span-5 space-y-6">
            <div>
              <p className="text-xs font-semibold text-blue-700">First-Time Database Setup</p>
              <h1 className="mt-2 text-balance text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                Connect Your Database
              </h1>
              <p className="mt-3 text-[15px] leading-relaxed text-slate-600">
                ClassDesk uses Supabase PostgreSQL, Auth, Row Level Security (RLS), and Storage
                to keep every coaching institute isolated and secure. Run the SQL script once to
                initialize all 8 tables and the <span className="font-mono text-xs font-semibold text-slate-900">{STORAGE_BUCKET}</span> bucket.
              </p>
            </div>

            {/* Credentials Form */}
            <form
              onSubmit={handleSaveAndCheck}
              className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
            >
              <div className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-blue-700" />
                <h2 className="text-sm font-bold text-slate-900">1. Supabase Project Keys</h2>
              </div>

              <div>
                <label htmlFor="sb-url" className="block text-xs font-semibold text-slate-700">
                  Supabase Project URL
                </label>
                <input
                  id="sb-url"
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://your-project-ref.supabase.co"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                />
              </div>

              <div>
                <label htmlFor="sb-key" className="block text-xs font-semibold text-slate-700">
                  Anon / Publishable Key
                </label>
                <input
                  id="sb-key"
                  type="password"
                  value={anonKey}
                  onChange={(e) => setAnonKey(e.target.value)}
                  placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6..."
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                />
              </div>

              {credError && (
                <p className="text-xs font-medium text-red-700">{credError}</p>
              )}

              <button
                type="submit"
                disabled={savingCreds || checking}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-60"
              >
                <Database className="h-4 w-4" />
                {savingCreds || checking ? 'Checking Connection...' : 'Save Keys & Verify Tables'}
              </button>
              <p className="text-xs leading-relaxed text-slate-500">
                Saving keys here stores them in <strong>this browser only</strong>. For public
                visitors (e.g. Netlify), add <span className="font-mono">VITE_SUPABASE_URL</span>{' '}
                and <span className="font-mono">VITE_SUPABASE_ANON_KEY</span> in your host’s
                Environment Variables and redeploy.
              </p>
            </form>

            {/* Table Checklist */}
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-slate-900">Required Tables (8)</h2>
                <span className="font-mono text-xs font-semibold text-slate-600 tabular-nums">
                  {checkResult.existingTables.length} / {REQUIRED_TABLES.length} ready
                </span>
              </div>

              {checkResult.errorMessage && (
                <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                  <span>{checkResult.errorMessage}</span>
                </div>
              )}

              <ul className="mt-3 grid grid-cols-2 gap-2">
                {REQUIRED_TABLES.map((table) => {
                  const exists = checkResult.existingTables.includes(table);
                  return (
                    <li
                      key={table}
                      className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 font-mono text-[11px] ${
                        exists
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                          : 'border-slate-200 bg-slate-50 text-slate-600'
                      }`}
                    >
                      {exists ? (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
                      ) : (
                        <span className="h-2 w-2 shrink-0 rounded-full bg-slate-300" />
                      )}
                      <span className="truncate">{table}</span>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Secondary Option: Preview Sandbox */}
            <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-5">
              <h3 className="text-sm font-bold text-slate-900">Want to explore first?</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Launch ClassDesk immediately in local preview mode with sample coaching data.
                Connect Supabase anytime from the dashboard.
              </p>
              <button
                type="button"
                onClick={onContinuePreview}
                className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-800"
              >
                Explore with Interactive Preview
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Right Column: Copyable SQL Script */}
          <div className="lg:col-span-7 flex flex-col">
            <div className="flex flex-1 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-3.5">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    2. Copy &amp; Run Setup SQL Script
                  </h2>
                  <p className="text-xs text-slate-500">
                    Creates 8 tables · RLS policies · Student portal RPC · <span className="font-mono">{STORAGE_BUCKET}</span> bucket
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopySql}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-700" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy SQL
                      </>
                    )}
                  </button>
                  <a
                    href={sqlEditorUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0"
                  >
                    Open SQL Editor
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>

              <div className="relative flex-1 bg-slate-950 overflow-auto max-h-[600px] min-h-[420px]">
                <pre className="p-5 font-mono text-[12px] leading-relaxed text-slate-200">
                  <code>{SUPABASE_SETUP_SQL}</code>
                </pre>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-white px-5 py-4">
                <p className="text-xs text-slate-600">
                  After pasting and running the SQL in Supabase, click the button to launch ClassDesk.
                </p>
                <button
                  type="button"
                  onClick={onRecheck}
                  disabled={checking}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  <RefreshCw className={`h-4 w-4 ${checking ? 'animate-spin' : ''}`} />
                  {checking ? 'Verifying...' : 'I have run it, check again'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
