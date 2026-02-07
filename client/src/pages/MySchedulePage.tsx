import { format, startOfWeek, endOfWeek, addWeeks, subWeeks } from 'date-fns';
import { useState } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from 'lucide-react';
import { useMySchedule } from '../hooks/useSchedule';
import { useAuthStore } from '../stores/authStore';

export function MySchedulePage() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const user = useAuthStore((s) => s.user);

  const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(currentDate, { weekStartsOn: 1 });

  const { data: schedule, isLoading } = useMySchedule(
    format(weekStart, 'yyyy-MM-dd'),
    format(weekEnd, 'yyyy-MM-dd')
  );

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">My Schedule</h1>

      {/* Navigation */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setCurrentDate(subWeeks(currentDate, 1))}
            className="btn-ghost p-2"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            onClick={() => setCurrentDate(addWeeks(currentDate, 1))}
            className="btn-ghost p-2"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
          <button
            onClick={() => setCurrentDate(new Date())}
            className="btn-secondary"
          >
            <CalendarIcon className="w-4 h-4 mr-2" />
            This Week
          </button>
        </div>
        <h2 className="text-lg font-semibold text-gray-900">
          {format(weekStart, 'MMM d')} - {format(weekEnd, 'MMM d, yyyy')}
        </h2>
      </div>

      {/* Schedule */}
      <div className="card overflow-hidden">
        {isLoading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
          </div>
        ) : !schedule || schedule.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            No assignments this week
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {schedule.map((day: { date: string; assignments: Array<{ id: string; jobName: string; jobCode: string; jobColor: string; startTime: string; endTime: string; status: string }> }) => (
              <div key={day.date} className="p-4">
                <h3 className="font-semibold text-gray-900 mb-3">
                  {format(new Date(day.date), 'EEEE, MMMM d')}
                </h3>
                <div className="space-y-2">
                  {day.assignments.map((assignment) => (
                    <div
                      key={assignment.id}
                      className="flex items-center gap-4 p-3 rounded-lg border border-gray-200"
                    >
                      <div
                        className="w-3 h-12 rounded"
                        style={{ backgroundColor: assignment.jobColor }}
                      />
                      <div className="flex-1">
                        <p className="font-medium text-gray-900">
                          {assignment.jobName}
                        </p>
                        <p className="text-sm text-gray-500">
                          {assignment.startTime} - {assignment.endTime}
                        </p>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          assignment.status === 'CONFIRMED'
                            ? 'bg-green-100 text-green-800'
                            : assignment.status === 'SCHEDULED'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {assignment.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
