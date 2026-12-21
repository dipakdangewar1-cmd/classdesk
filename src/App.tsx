import { useCallback, useEffect, useState } from 'react';
import type {
  AppView,
  AuthSession,
  DataSourceMode,
  Institute,
  PlanTier,
  StudentPortalBundle,
  TableCheckResult,
} from './types';
import { REQUIRED_TABLES } from './lib/constants';
import { checkSupabaseTables } from './lib/supabase';
import { signOutAuth } from './lib/dataStore';
import { BrandMark } from './components/BrandMark';
import { DatabaseSetupScreen } from './components/DatabaseSetupScreen';
import { LandingPage } from './components/LandingPage';
import { AuthPage } from './components/AuthPage';
import { OwnerDashboard } from './components/OwnerDashboard';
import { CheckInDesk } from './components/CheckInDesk';
import { StudentPassApp } from './components/StudentPassApp';
import { SuperAdminPanel } from './components/SuperAdminPanel';
import { OfflineIndicator } from './components/OfflineIndicator';
import { Toast, type ToastState } from './components/Toast';

const SESSION_KEY = 'classdesk_session_v1';

export default function App() {
  const [view, setView] = useState<AppView>('landing');
  const [booting, setBooting] = useState(true);
  const [checkingDb, setCheckingDb] = useState(false);
  const [dataSourceMode, setDataSourceMode] = useState<DataSourceMode>('preview');
  const [tableCheck, setTableCheck] = useState<TableCheckResult>({
    connected: false,
    configured: false,
    missingTables: [...REQUIRED_TABLES],
    existingTables: [],
    errorMessage: null,
  });

  const [authInitialTab, setAuthInitialTab] = useState<'login' | 'signup'>('login');
  const [authInitialPlan, setAuthInitialPlan] = useState<PlanTier>('basic');
  const [session, setSession] = useState<AuthSession | null>(null);
  const [kioskInstitute, setKioskInstitute] = useState<Institute | null>(null);
  const [studentBundle, setStudentBundle] = useState<StudentPortalBundle | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  const notify = useCallback((message: string, tone: ToastState['tone'] = 'info') => {
    setToast({ message, tone });
  }, []);

  const verifyDatabase = useCallback(
    async (navigateOnSuccess = false) => {
      setCheckingDb(true);
      const res = await checkSupabaseTables();
      setTableCheck(res);
      setCheckingDb(false);

      if (res.connected) {
        setDataSourceMode('supabase');
        if (navigateOnSuccess) {
          notify('Supabase database verified and connected!', 'success');
          setView('landing');
        }
      }
      return res;
    },
    [notify]
  );

  useEffect(() => {
    let active = true;
    (async () => {
      const res = await checkSupabaseTables();
      if (!active) return;
      setTableCheck(res);

      if (res.connected) {
        setDataSourceMode('supabase');
        // Check saved session
        try {
          const raw = localStorage.getItem(SESSION_KEY);
          if (raw) {
            const saved = JSON.parse(raw) as AuthSession;
            setSession(saved);
            if (saved.role === 'super_admin') setView('admin');
            else if (saved.role === 'owner' && saved.instituteId) setView('owner');
            else setView('landing');
          } else {
            setView('landing');
          }
        } catch {
          setView('landing');
        }
      } else if (res.configured) {
        // Supabase keys are configured, but required tables are not created yet
        setView('setup');
      } else {
        // Deployed without VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY yet:
        // show the public landing page cleanly instead of exposing setup to visitors
        setDataSourceMode('preview');
        setView('landing');
      }
      setBooting(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  const persistSession = (s: AuthSession | null) => {
    setSession(s);
    try {
      if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s));
      else localStorage.removeItem(SESSION_KEY);
    } catch {
      // ignore storage issues
    }
  };

  const handleOpenAuth = (mode: 'login' | 'signup', selectedPlan: PlanTier = 'basic') => {
    setAuthInitialTab(mode);
    setAuthInitialPlan(selectedPlan);
    setView('auth');
  };

  const handleLogout = async () => {
    await signOutAuth(dataSourceMode);
    persistSession(null);
    setStudentBundle(null);
    setKioskInstitute(null);
    setView('landing');
  };

  if (booting) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center gap-3 p-6">
        <BrandMark />
        <p className="text-sm text-slate-500">Checking database connection...</p>
      </div>
    );
  }

  return (
    <>
      {view === 'setup' && (
        <DatabaseSetupScreen
          checkResult={tableCheck}
          checking={checkingDb}
          onRecheck={async () => {
            const res = await verifyDatabase(true);
            if (!res.connected) {
              notify(
                res.errorMessage ||
                  `${res.missingTables.length} table(s) still missing. Please run the SQL script first.`,
                'error'
              );
            }
          }}
          onContinuePreview={() => {
            setDataSourceMode('preview');
            setView('landing');
            notify('Opened in interactive preview mode', 'info');
          }}
          onBackToApp={
            session?.role === 'owner'
              ? () => setView('owner')
              : session?.role === 'super_admin'
                ? () => setView('admin')
                : () => setView('landing')
          }
        />
      )}

      {view === 'landing' && (
        <LandingPage
          onOpenAuth={handleOpenAuth}
          onOpenSetup={() => setView('setup')}
          dataSourceMode={dataSourceMode}
        />
      )}

      {view === 'auth' && (
        <AuthPage
          mode={dataSourceMode}
          initialTab={authInitialTab}
          initialPlan={authInitialPlan}
          onBack={() => setView('landing')}
          onOwnerSuccess={(s) => {
            persistSession(s);
            setView('owner');
          }}
          onAdminSuccess={(s) => {
            persistSession(s);
            setView('admin');
          }}
          onStudentSuccess={(s, bundle) => {
            persistSession(s);
            setStudentBundle(bundle);
            setView('student');
          }}
          onNotify={notify}
        />
      )}

      {view === 'owner' && session?.instituteId && (
        <OwnerDashboard
          mode={dataSourceMode}
          instituteId={session.instituteId}
          onLaunchKiosk={(inst) => {
            setKioskInstitute(inst);
            setView('kiosk');
          }}
          onOpenSetup={() => setView('setup')}
          onLogout={handleLogout}
          onNotify={notify}
        />
      )}

      {view === 'kiosk' && kioskInstitute && (
        <CheckInDesk
          mode={dataSourceMode}
          institute={kioskInstitute}
          onExit={() => setView('owner')}
        />
      )}

      {view === 'student' && studentBundle && (
        <StudentPassApp bundle={studentBundle} onLogout={handleLogout} />
      )}

      {view === 'admin' && (
        <SuperAdminPanel
          mode={dataSourceMode}
          onLogout={handleLogout}
          onOpenSetup={() => setView('setup')}
          onNotify={notify}
        />
      )}

      <OfflineIndicator />
      <Toast toast={toast} onClose={() => setToast(null)} />
    </>
  );
}
