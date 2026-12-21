import { useState } from 'react';
import { Edit3, Plus, Trash2, UserPlus, X } from 'lucide-react';
import type {
  BatchSchedule,
  DataSourceMode,
  DayScheduleSlot,
  Teacher,
} from '../../types';
import { WEEK_DAYS } from '../../lib/constants';
import {
  createTeacher,
  deleteBatchSchedule,
  deleteTeacher,
  saveBatchSchedule,
} from '../../lib/dataStore';
import { makeId } from '../../lib/utils';

interface SchedulesTabProps {
  mode: DataSourceMode;
  instituteId: string;
  batchSchedules: BatchSchedule[];
  teachers: Teacher[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}

export function SchedulesTab({
  mode,
  instituteId,
  batchSchedules,
  teachers,
  onRefresh,
  onNotify,
}: SchedulesTabProps) {
  const [editing, setEditing] = useState<BatchSchedule | null>(null);
  const [saving, setSaving] = useState(false);

  // Quick Add Teacher state
  const [tName, setTName] = useState('');
  const [tSubject, setTSubject] = useState('');
  const [tPhone, setTPhone] = useState('');
  const [addingTeacher, setAddingTeacher] = useState(false);

  const openNewSchedule = () => {
    setEditing({
      id: `new-${makeId('batch')}`,
      institute_id: instituteId,
      title: '',
      description: '',
      slots: [{ day: 'Mon', time: '5:00 PM - 6:30 PM', subject: 'Mathematics', room: 'Room A' }],
      created_at: new Date().toISOString(),
    });
  };

  const handleSaveSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.title.trim()) return;
    setSaving(true);
    try {
      await saveBatchSchedule(mode, editing);
      await onRefresh();
      onNotify(`Saved "${editing.title}"`, 'success');
      setEditing(null);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to save schedule', 'error');
    } finally {
      setSaving(false);
    }
  };

  const updateSlot = (idx: number, patch: Partial<DayScheduleSlot>) => {
    if (!editing) return;
    const slots = editing.slots.map((s, i) => (i === idx ? { ...s, ...patch } : s));
    setEditing({ ...editing, slots });
  };

  const addSlot = () => {
    if (!editing) return;
    setEditing({
      ...editing,
      slots: [
        ...editing.slots,
        { day: 'Tue', time: '5:00 PM - 6:30 PM', subject: 'New Subject', room: 'Room A' },
      ],
    });
  };

  const removeSlot = (idx: number) => {
    if (!editing) return;
    setEditing({
      ...editing,
      slots: editing.slots.filter((_, i) => i !== idx),
    });
  };

  const handleDeleteSchedule = async (b: BatchSchedule) => {
    try {
      await deleteBatchSchedule(mode, b.id);
      await onRefresh();
      onNotify(`Deleted "${b.title}"`, 'info');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not delete schedule', 'error');
    }
  };

  const handleAddTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tName.trim() || !tPhone.trim()) return;
    setAddingTeacher(true);
    try {
      await createTeacher(mode, instituteId, { name: tName, subject: tSubject, phone: tPhone });
      setTName('');
      setTSubject('');
      setTPhone('');
      await onRefresh();
      onNotify('Teacher added', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to add teacher', 'error');
    } finally {
      setAddingTeacher(false);
    }
  };

  const handleRemoveTeacher = async (id: string) => {
    try {
      await deleteTeacher(mode, id);
      await onRefresh();
      onNotify('Teacher removed', 'info');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to remove teacher', 'error');
    }
  };

  return (
    <div className="space-y-8">
      {/* Batch Schedules Section */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">Weekly Batch &amp; Study Plans</h2>
            <p className="text-xs text-slate-500">
              Editable schedules automatically synced to each student’s pass app.
            </p>
          </div>
          <button
            type="button"
            onClick={openNewSchedule}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            Add Schedule
          </button>
        </div>

        <div className="grid gap-5 lg:grid-cols-3">
          {batchSchedules.map((batch) => (
            <div
              key={batch.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-base font-bold text-slate-900">{batch.title}</h3>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => setEditing({ ...batch, slots: [...batch.slots] })}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                      aria-label={`Edit ${batch.title}`}
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSchedule(batch)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700"
                      aria-label={`Delete ${batch.title}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">{batch.description}</p>

                <ul className="mt-4 divide-y divide-slate-100 border-t border-slate-100">
                  {batch.slots.map((slot, idx) => (
                    <li key={`${slot.day}-${idx}`} className="flex items-center justify-between gap-2 py-2 text-xs">
                      <div className="min-w-0">
                        <span className="font-mono font-semibold text-blue-700">{slot.day}</span>
                        <span className="mx-1.5 text-slate-300">·</span>
                        <span className="font-medium text-slate-900">{slot.subject}</span>
                      </div>
                      <span className="font-mono text-[11px] text-slate-500 whitespace-nowrap shrink-0 tabular-nums">
                        {slot.time}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Teachers Roster */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Faculty / Teachers</h2>
            <p className="text-xs text-slate-500">
              Assign teachers to students so they get a direct Call button inside their Student Pass.
            </p>
          </div>
        </div>

        <form onSubmit={handleAddTeacher} className="mt-4 grid gap-3 sm:grid-cols-4">
          <input
            required
            value={tName}
            onChange={(e) => setTName(e.target.value)}
            placeholder="Teacher name"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
          />
          <input
            required
            value={tSubject}
            onChange={(e) => setTSubject(e.target.value)}
            placeholder="Subject (e.g. Physics)"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
          />
          <input
            required
            inputMode="numeric"
            maxLength={10}
            value={tPhone}
            onChange={(e) => setTPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
            placeholder="10-digit phone"
            className="rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
          />
          <button
            type="submit"
            disabled={addingTeacher}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
          >
            <UserPlus className="h-4 w-4" />
            Add Teacher
          </button>
        </form>

        {teachers.length > 0 && (
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {teachers.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-slate-900">{t.name}</p>
                  <p className="truncate text-xs text-slate-600">{t.subject}</p>
                  <p className="font-mono text-xs text-slate-500 tabular-nums">{t.phone}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveTeacher(t.id)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700"
                  aria-label={`Remove ${t.name}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Edit Schedule Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setEditing(null)}
        >
          <div
            className="animate-panel max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
              <h3 className="text-base font-bold text-slate-900">
                {editing.id.startsWith('new-') ? 'Create Batch Schedule' : 'Edit Batch Schedule'}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveSchedule} className="space-y-4 p-6">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Batch Name</label>
                  <input
                    required
                    value={editing.title}
                    onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                    placeholder="e.g. 12th Commerce Morning"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Short Description</label>
                  <input
                    value={editing.description}
                    onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                    placeholder="Focus, board, or test cadence"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">Weekly Class Slots</label>
                  <button
                    type="button"
                    onClick={addSlot}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-800"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Slot
                  </button>
                </div>

                <div className="mt-2 space-y-2">
                  {editing.slots.map((slot, idx) => (
                    <div key={idx} className="grid grid-cols-12 items-center gap-2">
                      <select
                        value={slot.day}
                        onChange={(e) => updateSlot(idx, { day: e.target.value as DayScheduleSlot['day'] })}
                        className="col-span-3 rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs font-semibold"
                      >
                        {WEEK_DAYS.map((d) => (
                          <option key={d} value={d}>{d}</option>
                        ))}
                      </select>
                      <input
                        value={slot.time}
                        onChange={(e) => updateSlot(idx, { time: e.target.value })}
                        placeholder="4:00 PM - 5:30 PM"
                        className="col-span-4 rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                      />
                      <input
                        value={slot.subject}
                        onChange={(e) => updateSlot(idx, { subject: e.target.value })}
                        placeholder="Subject"
                        className="col-span-4 rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => removeSlot(idx)}
                        className="col-span-1 flex items-center justify-center rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700"
                        aria-label="Remove slot"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-blue-700 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save Schedule'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
