import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  CalendarClock,
  Check,
  Copy,
  IndianRupee,
  LayoutDashboard,
  LogOut,
  MonitorCheck,
  Settings,
  Users,
} from 'lucide-react';
import type { DataSourceMode, Institute, Payment, Student } from '../types';
import { loadOwnerWorkspace, type OwnerWorkspaceData } from '../lib/dataStore';
import { BrandMark } from './BrandMark';
import { PWAInstallButton } from './PWAInstallButton';
import { ReceiptModal } from './ReceiptModal';
import { OverviewTab } from './dashboard/OverviewTab';
import { StudentsTab } from './dashboard/StudentsTab';
import { FeesTab } from './dashboard/FeesTab';
import { SchedulesTab } from './dashboard/SchedulesTab';
import { ReportsTab } from './dashboard/ReportsTab';
import { SettingsTab } from './dashboard/SettingsTab';

type DashboardTab = 'overview' | 'students' | 'fees' | 'schedules' | 'reports' | 'settings';

interface OwnerDashboardProps {
  mode: DataSourceMode;
  instituteId: string;
  onLaunchKiosk: (institute: Institute) => void;
  onOpenSetup: () => void;
  onLogout: () => void;
  onNotify: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}

const TABS: Array<{ id: DashboardTab; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'students', label: 'Students', icon: Users },
  { id: 'fees', label: 'Fees', icon: IndianRupee },
  { id: 'schedules', label: 'Batch Plans', icon: CalendarClock },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function OwnerDashboard({
  mode,
  instituteId,
  onLaunchKiosk,
  onOpenSetup,
  onLogout,
  onNotify,
}: OwnerDashboardProps) {
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [workspace, setWorkspace] = useState<OwnerWorkspaceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [receipt, setReceipt] = useState<{ student: Student; payment: Payment } | null>(null);

  const refresh = useCallback(async () => {
    try {
      const data = await loadOwnerWorkspace(mode, instituteId);
      setWorkspace(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load workspace.');
    } finally {
      setLoading(false);
    }
  }, [mode, instituteId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const handleCopyCode = async () => {
    if (!workspace) return;
    try {
      await navigator.clipboard.writeText(workspace.institute.institute_code);
      setCopiedCode(true);
      onNotify(`Copied code ${workspace.institute.institute_code}`, 'success');
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      onNotify(`Code: ${workspace.institute.institute_code}`, 'info');
    }
  };

  if (loading && !workspace) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="space-y-2 text-center">
          <BrandMark />
          <p className="text-sm text-slate-500">Loading your coaching dashboard...</p>
        </div>
      </div>
    );
  }

  if (error || !workspace) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="max-w-md rounded-xl border border-slate-200 bg-white p-6 text-center">
          <h2 className="text-lg font-bold text-slate-900">Could not load dashboard</h2>
          <p className="mt-2 text-sm text-slate-600">{error || 'Workspace unavailable.'}</p>
          <div className="mt-5 flex justify-center gap-3">
            <button
              type="button"
              onClick={refresh}
              className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
            >
              Retry
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  const { institute } = workspace;

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <BrandMark size="sm" />
            <span className="hidden h-5 w-px bg-slate-200 sm:inline-block" aria-hidden="true" />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-slate-900">{institute.name}</p>
            </div>
            <button
              type="button"
              onClick={handleCopyCode}
              title="Copy institute code for student logins"
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0"
            >
              <span>{institute.institute_code}</span>
              {copiedCode ? (
                <Check className="h-3.5 w-3.5 text-emerald-700" />
              ) : (
                <Copy className="h-3.5 w-3.5 text-slate-400" />
              )}
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden md:block">
              <PWAInstallButton />
            </div>
            <button
              type="button"
              onClick={() => onLaunchKiosk(institute)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <MonitorCheck className="h-3.5 w-3.5" />
              Check-in Desk
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
              aria-label="Log out"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>

        {/* Navigation Tab Bar */}
        <div className="border-t border-slate-100 bg-white">
          <nav
            aria-label="Dashboard sections"
            className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-4 sm:px-6"
          >
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 border-b-2 px-3.5 py-3 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-blue-700 text-blue-700'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:py-8 animate-panel">
        {activeTab === 'overview' && (
          <OverviewTab
            institute={institute}
            students={workspace.students}
            payments={workspace.payments}
            onGoToFees={() => setActiveTab('fees')}
            onGoToStudents={() => setActiveTab('students')}
          />
        )}

        {activeTab === 'students' && (
          <StudentsTab
            mode={mode}
            institute={institute}
            students={workspace.students}
            teachers={workspace.teachers}
            batchSchedules={workspace.batchSchedules}
            onRefresh={refresh}
            onNotify={onNotify}
          />
        )}

        {activeTab === 'fees' && (
          <FeesTab
            mode={mode}
            institute={institute}
            students={workspace.students}
            onRefresh={refresh}
            onReceiptGenerated={(payload) => setReceipt(payload)}
            onNotify={onNotify}
          />
        )}

        {activeTab === 'schedules' && (
          <SchedulesTab
            mode={mode}
            instituteId={institute.id}
            batchSchedules={workspace.batchSchedules}
            teachers={workspace.teachers}
            onRefresh={refresh}
            onNotify={onNotify}
          />
        )}

        {activeTab === 'reports' && <ReportsTab payments={workspace.payments} />}

        {activeTab === 'settings' && (
          <SettingsTab
            mode={mode}
            institute={institute}
            batchSchedules={workspace.batchSchedules}
            paymentRequests={workspace.paymentRequests}
            platformSettings={workspace.platformSettings}
            onRefresh={refresh}
            onOpenSetup={onOpenSetup}
            onNotify={onNotify}
          />
        )}
      </main>

      {receipt && (
        <ReceiptModal
          institute={institute}
          student={receipt.student}
          payment={receipt.payment}
          onClose={() => setReceipt(null)}
        />
      )}
    </div>
  );
}
