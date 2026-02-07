import type { DaySchedule } from '@worker-scheduler/shared';
import { AssignmentCard } from './AssignmentCard';

interface CalendarDayViewProps {
  schedule: DaySchedule;
}

export function CalendarDayView({ schedule }: CalendarDayViewProps) {
  if (!schedule?.slots || schedule.slots.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-500">
        No jobs scheduled for this day
      </div>
    );
  }

  return (
    <div className="divide-y divide-gray-200">
      {schedule.slots.map((slot) => (
        <div key={slot.jobId} className="p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-3">
              <div
                className="w-4 h-4 rounded"
                style={{ backgroundColor: slot.jobColor }}
              />
              <div>
                <h3 className="font-semibold text-gray-900">{slot.jobName}</h3>
                <p className="text-sm text-gray-500">
                  {slot.startTime} - {slot.endTime} | {slot.jobCode}
                </p>
              </div>
            </div>
            <div className="text-right">
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                  slot.assignments.length >= slot.minEmployees
                    ? 'bg-green-100 text-green-800'
                    : 'bg-red-100 text-red-800'
                }`}
              >
                {slot.assignments.length} / {slot.minEmployees}-{slot.maxEmployees}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2">
            {slot.assignments.map((assignment) => (
              <AssignmentCard
                key={assignment.id}
                assignment={assignment}
                jobColor={slot.jobColor}
                variant="full"
              />
            ))}
            {slot.assignments.length === 0 && (
              <p className="text-sm text-gray-400 italic">No one assigned</p>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
