import { useQuery } from '@tanstack/react-query';
import { Calendar, Users, Briefcase, Clock } from 'lucide-react';
import { format } from 'date-fns';
import { useAuthStore } from '../stores/authStore';
import { scheduleApi } from '../api/schedule';
import { employeesApi } from '../api/employees';
import { jobsApi } from '../api/jobs';
import { Role } from '@worker-scheduler/shared';

export function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const isAdmin = user?.role === Role.ADMIN;
  const today = format(new Date(), 'yyyy-MM-dd');

  const todaySchedule = useQuery({
    queryKey: ['schedule', 'day', today],
    queryFn: () => scheduleApi.getDaySchedule(today),
  });

  const employees = useQuery({
    queryKey: ['employees', 'count'],
    queryFn: () => employeesApi.list({ pageSize: 1 }),
    enabled: isAdmin,
  });

  const jobs = useQuery({
    queryKey: ['jobs', 'count'],
    queryFn: () => jobsApi.list({ isActive: true }),
    enabled: isAdmin,
  });

  const totalAssignments = todaySchedule.data?.slots.reduce(
    (acc, slot) => acc + slot.assignments.length,
    0
  ) ?? 0;

  const understaffedSlots = todaySchedule.data?.slots.filter(
    (slot) => slot.assignments.length < slot.minEmployees
  ).length ?? 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-600">Welcome back, {user?.email}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={Calendar}
          label="Today's Assignments"
          value={totalAssignments}
          color="blue"
        />
        <StatCard
          icon={Clock}
          label="Understaffed Today"
          value={understaffedSlots}
          color={understaffedSlots > 0 ? 'red' : 'green'}
        />
        {isAdmin && (
          <>
            <StatCard
              icon={Users}
              label="Total Employees"
              value={employees.data?.total ?? 0}
              color="purple"
            />
            <StatCard
              icon={Briefcase}
              label="Active Jobs"
              value={jobs.data?.total ?? 0}
              color="orange"
            />
          </>
        )}
      </div>

      <div className="card p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          Today's Schedule - {format(new Date(), 'EEEE, MMMM d, yyyy')}
        </h2>

        {todaySchedule.isLoading ? (
          <div className="flex justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
          </div>
        ) : todaySchedule.data?.slots.length === 0 ? (
          <p className="text-gray-500 text-center py-8">No jobs scheduled for today</p>
        ) : (
          <div className="space-y-4">
            {todaySchedule.data?.slots.map((slot) => (
              <div
                key={slot.jobId}
                className="flex items-center justify-between p-4 rounded-lg border border-gray-200"
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: slot.jobColor }}
                  />
                  <div>
                    <p className="font-medium text-gray-900">{slot.jobName}</p>
                    <p className="text-sm text-gray-500">
                      {slot.startTime} - {slot.endTime}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className={`font-semibold ${
                    slot.assignments.length < slot.minEmployees
                      ? 'text-red-600'
                      : 'text-green-600'
                  }`}>
                    {slot.assignments.length} / {slot.minEmployees}-{slot.maxEmployees}
                  </p>
                  <p className="text-sm text-gray-500">
                    {slot.assignments.map((a) => a.employeeName).join(', ') || 'No one assigned'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  color,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: number;
  color: 'blue' | 'green' | 'red' | 'purple' | 'orange';
}) {
  const colors = {
    blue: 'bg-blue-50 text-blue-600',
    green: 'bg-green-50 text-green-600',
    red: 'bg-red-50 text-red-600',
    purple: 'bg-purple-50 text-purple-600',
    orange: 'bg-orange-50 text-orange-600',
  };

  return (
    <div className="card p-6">
      <div className="flex items-center gap-4">
        <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${colors[color]}`}>
          <Icon className="w-6 h-6" />
        </div>
        <div>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
          <p className="text-sm text-gray-500">{label}</p>
        </div>
      </div>
    </div>
  );
}
