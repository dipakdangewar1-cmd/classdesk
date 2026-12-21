import { useState } from 'react';
import { ArrowLeft, ArrowRight, Building2, GraduationCap, ShieldCheck } from 'lucide-react';
import type { AuthSession, DataSourceMode, PlanTier, StudentPortalBundle } from '../types';
import { SUPER_ADMIN_EMAIL } from '../lib/constants';
import { signInOwnerOrAdmin, signUpOwner, studentLoginLookup } from '../lib/dataStore';
import { BrandMark } from './BrandMark';

interface AuthPageProps {
  mode: DataSourceMode;
  initialTab?: 'login' | 'signup';
  initialPlan?: PlanTier;
  onBack: () => void;
  onOwnerSuccess: (session: AuthSession) => void;
  onAdminSuccess: (session: AuthSession) => void;
  onStudentSuccess: (session: AuthSession, bundle: StudentPortalBundle) => void;
  onNotify: (message: string, tone?: 'success' | 'error' | 'info') => void;
}

type RoleTab = 'owner' | 'student' | 'admin';

export function AuthPage({
  mode,
  initialTab = 'login',
  initialPlan = 'basic',
  onBack,
  onOwnerSuccess,
  onAdminSuccess,
  onStudentSuccess,
  onNotify,
}: AuthPageProps) {
  const [roleTab, setRoleTab] = useState<RoleTab>('owner');
  const [ownerFormMode, setOwnerFormMode] = useState<'login' | 'signup'>(initialTab);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Owner Login / Admin Login
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Owner Signup
  const [ownerName, setOwnerName] = useState('');
  const [instituteName, setInstituteName] = useState('');
  const [city, setCity] = useState('');
  const [phone, setPhone] = useState('');
  const [plan, setPlan] = useState<PlanTier>(initialPlan);

  // Student Passwordless Login
  const [instituteCode, setInstituteCode] = useState('');
  const [studentPhone, setStudentPhone] = useState('');

  const handleOwnerLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await signInOwnerOrAdmin(mode, email, password);
      if (res.isSuperAdmin) {
        onAdminSuccess({ role: 'super_admin', email: res.email });
        return;
      }
      if (res.institute) {
        onOwnerSuccess({
          role: 'owner',
          email: res.email,
          instituteId: res.institute.id,
          instituteCode: res.institute.institute_code,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  };

  const handleOwnerSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (password.length < 6) {
        throw new Error('Password must be at least 6 characters.');
      }
      const inst = await signUpOwner(mode, {
        ownerName,
        instituteName,
        city,
        phone,
        email,
        password,
        plan,
      });
      onNotify(`Trial activated! Your Institute Code is ${inst.institute_code}`, 'success');
      onOwnerSuccess({
        role: 'owner',
        email: inst.owner_email,
        instituteId: inst.id,
        instituteCode: inst.institute_code,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Signup failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleStudentLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const bundle = await studentLoginLookup(mode, instituteCode, studentPhone);
      onStudentSuccess(
        {
          role: 'student',
          instituteId: bundle.institute.id,
          studentId: bundle.student.id,
          instituteCode: bundle.institute.institute_code,
          studentPhone: bundle.student.phone,
        },
        bundle
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not find your student pass.');
    } finally {
      setLoading(false);
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const targetEmail = (email || SUPER_ADMIN_EMAIL).trim().toLowerCase();
      if (targetEmail !== SUPER_ADMIN_EMAIL) {
        throw new Error(`Super Admin access requires ${SUPER_ADMIN_EMAIL}.`);
      }
      const res = await signInOwnerOrAdmin(mode, targetEmail, password);
      if (!res.isSuperAdmin) {
        throw new Error(`Super Admin access requires ${SUPER_ADMIN_EMAIL}.`);
      }
      onAdminSuccess({ role: 'super_admin', email: res.email });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Admin sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  const fillPreviewDemo = (target: RoleTab) => {
    setError(null);
    if (target === 'owner') {
      setEmail('owner@classdesk.in');
      setPassword('demo1234');
      setOwnerFormMode('login');
    } else if (target === 'student') {
      setInstituteCode('APX9K2');
      setStudentPhone('9823010101');
    } else {
      setEmail(SUPER_ADMIN_EMAIL);
      setPassword('admin1234');
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900 whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>
          <BrandMark size="sm" />
          <div className="w-16" aria-hidden="true" />
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
        <div className="animate-panel w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
          <div className="text-center">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
              {roleTab === 'student'
                ? 'Open Your Student Pass'
                : roleTab === 'admin'
                  ? 'Super Admin Console'
                  : ownerFormMode === 'signup'
                    ? 'Start Your 14-Day Free Trial'
                    : 'Sign in to ClassDesk'}
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              {roleTab === 'student'
                ? 'Enter your institute code and registered mobile number.'
                : roleTab === 'admin'
                  ? 'Manage institutes, activations, and payment requests.'
                  : ownerFormMode === 'signup'
                    ? 'Get your unique 6-character institute code instantly.'
                    : 'Manage students, fees, receipts, and reception check-ins.'}
            </p>
          </div>

          {/* 3 Role Tabs */}
          <div
            role="tablist"
            aria-label="Account role"
            className="mt-6 grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1"
          >
            {[
              { id: 'owner' as const, label: 'Coaching Owner', icon: Building2 },
              { id: 'student' as const, label: 'Student', icon: GraduationCap },
              { id: 'admin' as const, label: 'Super Admin', icon: ShieldCheck },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = roleTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setRoleTab(tab.id);
                    setError(null);
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded-md px-2 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {error && (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800">
              {error}
            </div>
          )}

          {/* COACHING OWNER */}
          {roleTab === 'owner' && (
            <div className="mt-6">
              <div className="mb-5 flex border-b border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    setOwnerFormMode('login');
                    setError(null);
                  }}
                  className={`flex-1 pb-2.5 text-sm font-semibold border-b-2 transition-colors ${
                    ownerFormMode === 'login'
                      ? 'border-blue-700 text-blue-700'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Owner Login
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOwnerFormMode('signup');
                    setError(null);
                  }}
                  className={`flex-1 pb-2.5 text-sm font-semibold border-b-2 transition-colors ${
                    ownerFormMode === 'signup'
                      ? 'border-blue-700 text-blue-700'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Start 14-Day Trial
                </button>
              </div>

              {ownerFormMode === 'login' ? (
                <form onSubmit={handleOwnerLogin} className="space-y-4">
                  <div>
                    <label htmlFor="owner-email" className="block text-xs font-semibold text-slate-700">
                      Email Address
                    </label>
                    <input
                      id="owner-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="owner@institute.in"
                      className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                    />
                  </div>
                  <div>
                    <label htmlFor="owner-password" className="block text-xs font-semibold text-slate-700">
                      Password
                    </label>
                    <input
                      id="owner-password"
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-700 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-800 disabled:opacity-60"
                  >
                    {loading ? 'Signing in...' : 'Sign In to Dashboard'}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>
              ) : (
                <form onSubmit={handleOwnerSignup} className="space-y-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor="signup-owner" className="block text-xs font-semibold text-slate-700">
                        Owner Name
                      </label>
                      <input
                        id="signup-owner"
                        required
                        value={ownerName}
                        onChange={(e) => setOwnerName(e.target.value)}
                        placeholder="Rajesh Deshmukh"
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                      />
                    </div>
                    <div>
                      <label htmlFor="signup-city" className="block text-xs font-semibold text-slate-700">
                        City
                      </label>
                      <input
                        id="signup-city"
                        required
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="Pune"
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="signup-inst" className="block text-xs font-semibold text-slate-700">
                      Institute Name
                    </label>
                    <input
                      id="signup-inst"
                      required
                      value={instituteName}
                      onChange={(e) => setInstituteName(e.target.value)}
                      placeholder="Apex Science Academy"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor="signup-phone" className="block text-xs font-semibold text-slate-700">
                        Phone Number
                      </label>
                      <input
                        id="signup-phone"
                        required
                        inputMode="numeric"
                        maxLength={10}
                        value={phone}
                        onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                        placeholder="9823001122"
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                      />
                    </div>
                    <div>
                      <label htmlFor="signup-plan" className="block text-xs font-semibold text-slate-700">
                        Plan (14-Day Trial)
                      </label>
                      <select
                        id="signup-plan"
                        value={plan}
                        onChange={(e) => setPlan(e.target.value as PlanTier)}
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                      >
                        <option value="basic">Basic — ₹499/mo</option>
                        <option value="pro">Pro — ₹999/mo</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label htmlFor="signup-email" className="block text-xs font-semibold text-slate-700">
                      Email Address
                    </label>
                    <input
                      id="signup-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="owner@institute.in"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                    />
                  </div>
                  <div>
                    <label htmlFor="signup-pass" className="block text-xs font-semibold text-slate-700">
                      Password
                    </label>
                    <input
                      id="signup-pass"
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-700 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-800 disabled:opacity-60"
                  >
                    {loading ? 'Creating Institute...' : 'Create Account & Start Free Trial'}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>
              )}
            </div>
          )}

          {/* STUDENT (PASSWORDLESS) */}
          {roleTab === 'student' && (
            <form onSubmit={handleStudentLogin} className="mt-6 space-y-4">
              <div>
                <label htmlFor="stu-code" className="block text-xs font-semibold text-slate-700">
                  Institute Code
                </label>
                <input
                  id="stu-code"
                  required
                  value={instituteCode}
                  onChange={(e) => setInstituteCode(e.target.value.toUpperCase().slice(0, 8))}
                  placeholder="APX9K2"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 font-mono text-base font-semibold uppercase tracking-widest focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                />
              </div>
              <div>
                <label htmlFor="stu-phone" className="block text-xs font-semibold text-slate-700">
                  Registered Mobile Number
                </label>
                <input
                  id="stu-phone"
                  required
                  inputMode="numeric"
                  maxLength={10}
                  value={studentPhone}
                  onChange={(e) => setStudentPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="9823010101"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 font-mono text-base tabular-nums focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-60"
              >
                {loading ? 'Verifying Pass...' : 'Open Student Pass App'}
                <ArrowRight className="h-4 w-4" />
              </button>
              <p className="text-center text-xs text-slate-500">
                No password required. Ask your coaching reception for your 6-character code.
              </p>
            </form>
          )}

          {/* SUPER ADMIN */}
          {roleTab === 'admin' && (
            <form onSubmit={handleAdminLogin} className="mt-6 space-y-4">
              <div>
                <label htmlFor="admin-email" className="block text-xs font-semibold text-slate-700">
                  Super Admin Email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={SUPER_ADMIN_EMAIL}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                />
              </div>
              <div>
                <label htmlFor="admin-pass" className="block text-xs font-semibold text-slate-700">
                  Password
                </label>
                <input
                  id="admin-pass"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter admin password"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-60"
              >
                {loading ? 'Authenticating...' : 'Enter Super Admin Panel'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          )}

          {/* Preview quick-fill helper only when not connected to live Supabase */}
          {mode === 'preview' && (
            <div className="mt-6 flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs">
              <span className="text-slate-600">Preview sandbox credentials</span>
              <button
                type="button"
                onClick={() => fillPreviewDemo(roleTab)}
                className="font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap"
              >
                Fill {roleTab === 'owner' ? 'Owner' : roleTab === 'student' ? 'Student' : 'Admin'} Demo
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
