import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Search, Clock, Users } from 'lucide-react';
import { jobsApi, type Job } from '../api/jobs';
import { qualificationsApi } from '../api/qualifications';
import { useUIStore } from '../stores/uiStore';
import { Modal } from '../components/ui/Modal';
import { DAY_NAMES, DayOfWeek } from '@worker-scheduler/shared';

export function JobsPage() {
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingJob, setEditingJob] = useState<Job | null>(null);
  const queryClient = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);

  const jobs = useQuery({
    queryKey: ['jobs', search],
    queryFn: () => jobsApi.list({ isActive: true }),
  });

  const filteredJobs = jobs.data?.data.filter(
    (job) =>
      job.name.toLowerCase().includes(search.toLowerCase()) ||
      job.code.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900">Jobs</h1>
        <button onClick={() => setShowForm(true)} className="btn-primary">
          <Plus className="w-4 h-4 mr-2" />
          Add Job
        </button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search jobs..."
          className="input pl-10"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {jobs.isLoading ? (
          <div className="col-span-full flex justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
          </div>
        ) : filteredJobs?.length === 0 ? (
          <div className="col-span-full text-center py-12 text-gray-500">
            No jobs found
          </div>
        ) : (
          filteredJobs?.map((job) => (
            <div
              key={job.id}
              onClick={() => setEditingJob(job)}
              className="card p-4 hover:shadow-md transition-shadow cursor-pointer"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div
                    className="w-4 h-4 rounded"
                    style={{ backgroundColor: job.color }}
                  />
                  <div>
                    <h3 className="font-semibold text-gray-900">{job.name}</h3>
                    <p className="text-sm text-gray-500">{job.code}</p>
                  </div>
                </div>
              </div>

              <div className="space-y-2 text-sm text-gray-600">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  {job.startTime} - {job.endTime}
                </div>
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  {job.minEmployees} - {job.maxEmployees} employees
                </div>
              </div>

              <div className="flex flex-wrap gap-1 mt-3">
                {job.allowedDays.map((d) => (
                  <span
                    key={d.dayOfWeek}
                    className="px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded"
                  >
                    {DAY_NAMES[d.dayOfWeek].slice(0, 3)}
                  </span>
                ))}
              </div>
            </div>
          ))
        )}
      </div>

      {(showForm || editingJob) && (
        <JobFormModal
          job={editingJob}
          onClose={() => {
            setShowForm(false);
            setEditingJob(null);
          }}
        />
      )}
    </div>
  );
}

function JobFormModal({
  job,
  onClose,
}: {
  job: Job | null;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);
  const isEditing = !!job;

  const [form, setForm] = useState({
    name: job?.name ?? '',
    code: job?.code ?? '',
    description: job?.description ?? '',
    startTime: job?.startTime ?? '09:00',
    endTime: job?.endTime ?? '17:00',
    minEmployees: job?.minEmployees ?? 1,
    maxEmployees: job?.maxEmployees ?? 5,
    color: job?.color ?? '#3B82F6',
    allowedDays: job?.allowedDays.map((d) => d.dayOfWeek) ?? [0, 1, 2, 3, 4],
    qualificationIds:
      job?.qualifications?.map((q) => q.qualification.id) ?? [],
  });

  const qualifications = useQuery({
    queryKey: ['qualifications'],
    queryFn: () => qualificationsApi.list({ pageSize: 100 }),
  });

  const createJob = useMutation({
    mutationFn: jobsApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
      addToast({ type: 'success', message: 'Job created' });
      onClose();
    },
    onError: () => {
      addToast({ type: 'error', message: 'Failed to create job' });
    },
  });

  const updateJob = useMutation({
    mutationFn: ({ id, data }: { id: string; data: typeof form }) =>
      jobsApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
      addToast({ type: 'success', message: 'Job updated' });
      onClose();
    },
    onError: () => {
      addToast({ type: 'error', message: 'Failed to update job' });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isEditing) {
      updateJob.mutate({ id: job.id, data: form });
    } else {
      createJob.mutate(form);
    }
  };

  const toggleDay = (day: DayOfWeek) => {
    setForm((f) => ({
      ...f,
      allowedDays: f.allowedDays.includes(day)
        ? f.allowedDays.filter((d) => d !== day)
        : [...f.allowedDays, day],
    }));
  };

  return (
    <Modal onClose={onClose} title={isEditing ? 'Edit Job' : 'Add Job'} size="lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Name</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="input"
              required
            />
          </div>
          <div>
            <label className="label">Code</label>
            <input
              type="text"
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
              className="input"
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Start Time</label>
            <input
              type="time"
              value={form.startTime}
              onChange={(e) => setForm({ ...form, startTime: e.target.value })}
              className="input"
              required
            />
          </div>
          <div>
            <label className="label">End Time</label>
            <input
              type="time"
              value={form.endTime}
              onChange={(e) => setForm({ ...form, endTime: e.target.value })}
              className="input"
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="label">Min Employees</label>
            <input
              type="number"
              min="0"
              value={form.minEmployees}
              onChange={(e) => setForm({ ...form, minEmployees: parseInt(e.target.value) })}
              className="input"
            />
          </div>
          <div>
            <label className="label">Max Employees</label>
            <input
              type="number"
              min="1"
              value={form.maxEmployees}
              onChange={(e) => setForm({ ...form, maxEmployees: parseInt(e.target.value) })}
              className="input"
            />
          </div>
          <div>
            <label className="label">Color</label>
            <input
              type="color"
              value={form.color}
              onChange={(e) => setForm({ ...form, color: e.target.value })}
              className="input h-10"
            />
          </div>
        </div>

        <div>
          <label className="label">Days of Week</label>
          <div className="flex gap-2 mt-2">
            {DAY_NAMES.map((name, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => toggleDay(idx)}
                className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                  form.allowedDays.includes(idx)
                    ? 'bg-primary-100 text-primary-700 border-2 border-primary-500'
                    : 'bg-gray-100 text-gray-700 border-2 border-transparent hover:bg-gray-200'
                }`}
              >
                {name.slice(0, 3)}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="label">Required Qualifications</label>
          <div className="flex flex-wrap gap-2 mt-2">
            {qualifications.data?.data.map((qual) => (
              <button
                key={qual.id}
                type="button"
                onClick={() =>
                  setForm((f) => ({
                    ...f,
                    qualificationIds: f.qualificationIds.includes(qual.id)
                      ? f.qualificationIds.filter((q) => q !== qual.id)
                      : [...f.qualificationIds, qual.id],
                  }))
                }
                className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                  form.qualificationIds.includes(qual.id)
                    ? 'bg-primary-100 text-primary-700 border-2 border-primary-500'
                    : 'bg-gray-100 text-gray-700 border-2 border-transparent hover:bg-gray-200'
                }`}
              >
                {qual.code}
              </button>
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-4">
          <button type="button" onClick={onClose} className="btn-secondary">
            Cancel
          </button>
          <button
            type="submit"
            disabled={createJob.isPending || updateJob.isPending}
            className="btn-primary"
          >
            {isEditing ? 'Save Changes' : 'Create Job'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
