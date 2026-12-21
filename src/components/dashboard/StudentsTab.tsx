import { useMemo, useState } from 'react';
import { Plus, Search, Trash2, Upload, X } from 'lucide-react';
import type {
  BatchSchedule,
  DataSourceMode,
  FeePaymentStatus,
  FeePlanMonths,
  Institute,
  Student,
  Teacher,
} from '../../types';
import { createStudent, deleteStudent, uploadStudentPhoto } from '../../lib/dataStore';
import {
  addMonthsISO,
  daysRemaining,
  formatDateIN,
  formatINR,
  getFeeAmountForPlan,
  getPlanLabel,
  getStudentStatus,
  todayISO,
} from '../../lib/utils';
import { Avatar } from '../Avatar';

interface StudentsTabProps {
  mode: DataSourceMode;
  institute: Institute;
  students: Student[];
  teachers: Teacher[];
  batchSchedules: BatchSchedule[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}

type StatusFilter = 'all' | 'active' | 'due_today' | 'expired';

export function StudentsTab({
  mode,
  institute,
  students,
  teachers,
  batchSchedules,
  onRefresh,
  onNotify,
}: StudentsTabProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [modalOpen, setModalOpen] = useState(false);

  // Add student modal state
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [planMonths, setPlanMonths] = useState<FeePlanMonths>(1);
  const [startDate, setStartDate] = useState(todayISO());
  const [teacherId, setTeacherId] = useState<string>('');
  const [batchScheduleId, setBatchScheduleId] = useState<string>(batchSchedules[0]?.id || '');
  const [initialFeeStatus, setInitialFeeStatus] = useState<FeePaymentStatus>('paid');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const feeAmount = getFeeAmountForPlan(institute.fee_plans, planMonths);
  const calculatedExpiry = addMonthsISO(startDate || todayISO(), planMonths);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      const status = getStudentStatus(s.expiry_date, s.initial_fee_status);
      if (filter !== 'all' && status !== filter) return false;
      if (!q) return true;
      const batchName = batchSchedules.find((b) => b.id === s.batch_schedule_id)?.title || '';
      return (
        s.name.toLowerCase().includes(q) ||
        s.phone.includes(q) ||
        batchName.toLowerCase().includes(q)
      );
    });
  }, [students, search, filter, batchSchedules]);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const resetForm = () => {
    setName('');
    setPhone('');
    setPlanMonths(1);
    setStartDate(todayISO());
    setTeacherId(teachers[0]?.id || '');
    setBatchScheduleId(batchSchedules[0]?.id || '');
    setInitialFeeStatus('paid');
    setPhotoFile(null);
    setPhotoPreview(null);
  };

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      let photoUrl: string | null = null;
      if (photoFile) {
        photoUrl = await uploadStudentPhoto(mode, institute.id, photoFile);
      }
      await createStudent(mode, institute.id, {
        name,
        phone,
        photo_url: photoUrl,
        plan_months: planMonths,
        fee_amount: feeAmount,
        start_date: startDate,
        expiry_date: initialFeeStatus === 'due' ? todayISO() : calculatedExpiry,
        teacher_id: teacherId || null,
        batch_schedule_id: batchScheduleId || null,
        initial_fee_status: initialFeeStatus,
      });
      await onRefresh();
      onNotify(`${name} added successfully`, 'success');
      setModalOpen(false);
      resetForm();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to add student', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (stu: Student) => {
    try {
      await deleteStudent(mode, stu.id);
      await onRefresh();
      onNotify(`Removed ${stu.name}`, 'info');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not delete student', 'error');
    }
  };

  const renderStatus = (stu: Student) => {
    const status = getStudentStatus(stu.expiry_date, stu.initial_fee_status);
    const left = daysRemaining(stu.expiry_date);
    if (status === 'active') {
      return (
        <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-800 whitespace-nowrap">
          Active · {left}d
        </span>
      );
    }
    if (status === 'due_today') {
      return (
        <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800 whitespace-nowrap">
          Due Today
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-800 whitespace-nowrap">
        Expired · {Math.abs(left)}d
      </span>
    );
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, phone, or batch..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
            />
          </div>

          <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1 overflow-x-auto">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'active', label: 'Active' },
                { id: 'due_today', label: 'Due Today' },
                { id: 'expired', label: 'Expired' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFilter(opt.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  filter === opt.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            resetForm();
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          Add Student
        </button>
      </div>

      {/* Table / Empty state */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {filtered.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="text-sm font-semibold text-slate-800">No students match this view</p>
            <p className="mt-1 text-xs text-slate-500">
              Add a new student or load demo records from Subscription &amp; Settings.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="px-5 py-3">Student</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Batch / Plan</th>
                  <th className="px-4 py-3 text-right">Fee Amount</th>
                  <th className="px-4 py-3">Expiry Date</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((stu) => {
                  const batch = batchSchedules.find((b) => b.id === stu.batch_schedule_id);
                  const teacher = teachers.find((t) => t.id === stu.teacher_id);
                  return (
                    <tr key={stu.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar name={stu.name} src={stu.photo_url} size="sm" />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-slate-900">{stu.name}</p>
                            {teacher && (
                              <p className="truncate text-xs text-slate-500">{teacher.name}</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-700 tabular-nums">
                        {stu.phone}
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-xs font-semibold text-slate-800">
                          {batch?.title || 'Unassigned'}
                        </p>
                        <p className="text-xs text-slate-500">{getPlanLabel(stu.plan_months)}</p>
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-sm font-semibold text-slate-900 tabular-nums">
                        {formatINR(stu.fee_amount)}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700 tabular-nums">
                        {formatDateIN(stu.expiry_date)}
                      </td>
                      <td className="px-4 py-3">{renderStatus(stu)}</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleDelete(stu)}
                          className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-700"
                          aria-label={`Remove ${stu.name}`}
                          title="Remove student"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Student Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-student-title"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="animate-panel max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
              <h3 id="add-student-title" className="text-base font-bold text-slate-900">
                Add New Student
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAddStudent} className="space-y-4 p-6">
              {/* Photo Upload */}
              <div className="flex items-center gap-4">
                <Avatar name={name || 'New Student'} src={photoPreview} size="lg" />
                <div>
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                    <Upload className="h-3.5 w-3.5" />
                    Upload Photo
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={handlePhotoChange}
                    />
                  </label>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Saved to Supabase <span className="font-mono">student-photos</span> bucket
                  </p>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="stu-add-name" className="block text-xs font-semibold text-slate-700">
                    Full Name
                  </label>
                  <input
                    id="stu-add-name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Aarav Kulkarni"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                  />
                </div>
                <div>
                  <label htmlFor="stu-add-phone" className="block text-xs font-semibold text-slate-700">
                    Phone Number
                  </label>
                  <input
                    id="stu-add-phone"
                    required
                    inputMode="numeric"
                    maxLength={10}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="9823010101"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label htmlFor="stu-add-plan" className="block text-xs font-semibold text-slate-700">
                    Fee Plan
                  </label>
                  <select
                    id="stu-add-plan"
                    value={planMonths}
                    onChange={(e) => setPlanMonths(Number(e.target.value) as FeePlanMonths)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                  >
                    <option value={1}>1 Month ({formatINR(institute.fee_plans.months_1)})</option>
                    <option value={3}>3 Months ({formatINR(institute.fee_plans.months_3)})</option>
                    <option value={6}>6 Months ({formatINR(institute.fee_plans.months_6)})</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="stu-add-start" className="block text-xs font-semibold text-slate-700">
                    Start Date
                  </label>
                  <input
                    id="stu-add-start"
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Expiry Date (Auto)
                  </label>
                  <div className="mt-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs font-semibold text-slate-700 tabular-nums">
                    {initialFeeStatus === 'due' ? formatDateIN(todayISO()) : formatDateIN(calculatedExpiry)}
                  </div>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="stu-add-teacher" className="block text-xs font-semibold text-slate-700">
                    Assign Teacher
                  </label>
                  <select
                    id="stu-add-teacher"
                    value={teacherId}
                    onChange={(e) => setTeacherId(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                  >
                    <option value="">No teacher assigned</option>
                    {teachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.subject})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="stu-add-batch" className="block text-xs font-semibold text-slate-700">
                    Assign Batch Schedule
                  </label>
                  <select
                    id="stu-add-batch"
                    value={batchScheduleId}
                    onChange={(e) => setBatchScheduleId(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
                  >
                    {batchSchedules.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-700">Initial Fee Status</p>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: 'paid', label: 'Paid (Active immediately)' },
                      { id: 'due', label: 'Due Today (Collect at desk)' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setInitialFeeStatus(opt.id)}
                      className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                        initialFeeStatus === opt.id
                          ? opt.id === 'paid'
                            ? 'border-emerald-700 bg-emerald-50 text-emerald-800'
                            : 'border-amber-600 bg-amber-50 text-amber-900'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-blue-700 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
                >
                  {submitting ? 'Saving...' : 'Save Student'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
