import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format, addDays, startOfWeek } from 'date-fns';
import { Wand2, Check, X, AlertTriangle, BarChart3 } from 'lucide-react';
import { autoScheduleApi } from '../api/autoSchedule';
import { departmentsApi } from '../api/departments';
import { jobsApi } from '../api/jobs';
import { useUIStore } from '../stores/uiStore';
import type { AutoSchedulePreview } from '@worker-scheduler/shared';

export function AutoSchedulePage() {
  const queryClient = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);
  const [preview, setPreview] = useState<AutoSchedulePreview | null>(null);

  const nextMonday = startOfWeek(addDays(new Date(), 7), { weekStartsOn: 1 });
  const [form, setForm] = useState({
    startDate: format(nextMonday, 'yyyy-MM-dd'),
    endDate: format(addDays(nextMonday, 6), 'yyyy-MM-dd'),
    departmentId: '',
    jobIds: [] as string[],
  });

  const departments = useQuery({
    queryKey: ['departments'],
    queryFn: () => departmentsApi.list({ pageSize: 100 }),
  });

  const jobs = useQuery({
    queryKey: ['jobs'],
    queryFn: () => jobsApi.list({ isActive: true }),
  });

  const runSchedule = useMutation({
    mutationFn: autoScheduleApi.run,
    onSuccess: (data) => {
      setPreview(data);
      addToast({ type: 'success', message: 'Schedule preview generated' });
    },
    onError: () => {
      addToast({ type: 'error', message: 'Failed to generate schedule' });
    },
  });

  const applySchedule = useMutation({
    mutationFn: (runId: string) => autoScheduleApi.apply(runId),
    onSuccess: () => {
      setPreview(null);
      queryClient.invalidateQueries({ queryKey: ['schedule'] });
      addToast({ type: 'success', message: 'Schedule applied successfully!' });
    },
    onError: () => {
      addToast({ type: 'error', message: 'Failed to apply schedule' });
    },
  });

  const cancelSchedule = useMutation({
    mutationFn: (runId: string) => autoScheduleApi.cancel(runId),
    onSuccess: () => {
      setPreview(null);
      addToast({ type: 'info', message: 'Schedule cancelled' });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runSchedule.mutate({
      startDate: form.startDate,
      endDate: form.endDate,
      departmentId: form.departmentId || undefined,
      jobIds: form.jobIds.length > 0 ? form.jobIds : undefined,
    });
  };

  if (preview) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-900">Schedule Preview</h1>
          <div className="flex gap-2">
            <button
              onClick={() => cancelSchedule.mutate(preview.runId)}
              disabled={cancelSchedule.isPending}
              className="btn-secondary"
            >
              <X className="w-4 h-4 mr-2" />
              Cancel
            </button>
            <button
              onClick={() => applySchedule.mutate(preview.runId)}
              disabled={applySchedule.isPending}
              className="btn-primary"
            >
              <Check className="w-4 h-4 mr-2" />
              Apply Schedule
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="card p-4">
            <p className="text-sm text-gray-500">Total Slots</p>
            <p className="text-2xl font-bold">{preview.stats.totalSlots}</p>
          </div>
          <div className="card p-4">
            <p className="text-sm text-gray-500">Filled Slots</p>
            <p className="text-2xl font-bold text-green-600">
              {preview.stats.filledSlots}
            </p>
          </div>
          <div className="card p-4">
            <p className="text-sm text-gray-500">Understaffed</p>
            <p className="text-2xl font-bold text-red-600">
              {preview.stats.understaffedSlots}
            </p>
          </div>
        </div>

        {/* Warnings */}
        {preview.warnings.length > 0 && (
          <div className="card p-4 border-yellow-200 bg-yellow-50">
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle className="w-5 h-5 text-yellow-600" />
              <h3 className="font-semibold text-yellow-800">Warnings</h3>
            </div>
            <ul className="space-y-1 text-sm text-yellow-700">
              {preview.warnings.map((w, i) => (
                <li key={i}>{w}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Assignments preview */}
        <div className="card overflow-hidden">
          <div className="p-4 border-b border-gray-200">
            <h3 className="font-semibold text-gray-900">
              Proposed Assignments ({preview.assignments.length})
            </h3>
          </div>
          <div className="max-h-96 overflow-y-auto divide-y divide-gray-200">
            {preview.assignments.map((a, i) => (
              <div key={i} className="p-3 flex items-center justify-between">
                <div>
                  <p className="font-medium">{a.employeeName}</p>
                  <p className="text-sm text-gray-500">{a.jobName}</p>
                </div>
                <p className="text-sm text-gray-600">{a.date}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Fairness Report */}
        <div className="card overflow-hidden">
          <div className="p-4 border-b border-gray-200 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-gray-500" />
            <h3 className="font-semibold text-gray-900">Fairness Report</h3>
          </div>
          <div className="p-4 space-y-3">
            {preview.fairnessReport.map((r) => (
              <div key={r.employeeId} className="flex items-center gap-4">
                <span className="w-32 truncate text-sm font-medium">
                  {r.employeeName}
                </span>
                <div className="flex-1 bg-gray-100 rounded-full h-4 overflow-hidden">
                  <div
                    className="h-full bg-primary-500 rounded-full"
                    style={{
                      width: `${Math.min(
                        100,
                        (r.totalAssignments /
                          Math.max(
                            1,
                            Math.max(...preview.fairnessReport.map((x) => x.totalAssignments))
                          )) *
                          100
                      )}%`,
                    }}
                  />
                </div>
                <span className="text-sm font-medium w-8 text-right">
                  {r.totalAssignments}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Auto Schedule</h1>

      <div className="card p-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="label">Start Date</label>
              <input
                type="date"
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className="input"
                required
              />
            </div>
            <div>
              <label className="label">End Date</label>
              <input
                type="date"
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                className="input"
                required
              />
            </div>
          </div>

          <div>
            <label className="label">Department (optional)</label>
            <select
              value={form.departmentId}
              onChange={(e) => setForm({ ...form, departmentId: e.target.value })}
              className="input"
            >
              <option value="">All Departments</option>
              {departments.data?.data.map((dept) => (
                <option key={dept.id} value={dept.id}>
                  {dept.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="label">Jobs (optional - leave empty for all)</label>
            <div className="flex flex-wrap gap-2 mt-2">
              {jobs.data?.data.map((job) => (
                <button
                  key={job.id}
                  type="button"
                  onClick={() =>
                    setForm((f) => ({
                      ...f,
                      jobIds: f.jobIds.includes(job.id)
                        ? f.jobIds.filter((id) => id !== job.id)
                        : [...f.jobIds, job.id],
                    }))
                  }
                  className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                    form.jobIds.includes(job.id)
                      ? 'bg-primary-100 text-primary-700 border-2 border-primary-500'
                      : 'bg-gray-100 text-gray-700 border-2 border-transparent hover:bg-gray-200'
                  }`}
                >
                  {job.code}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={runSchedule.isPending}
            className="btn-primary w-full"
          >
            <Wand2 className="w-4 h-4 mr-2" />
            {runSchedule.isPending ? 'Generating...' : 'Generate Schedule Preview'}
          </button>
        </form>
      </div>
    </div>
  );
}
