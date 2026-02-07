import { format, parseISO, isToday } from 'date-fns';
import type { DaySchedule } from '@worker-scheduler/shared';

interface CalendarWeekViewProps {
  schedule: DaySchedule[];
}

export function CalendarWeekView({ schedule }: CalendarWeekViewProps) {
  return (
    <div className="overflow-x-auto">
      <div className="min-w-[800px]">
        {/* Header */}
        <div className="grid grid-cols-7 border-b border-gray-200">
          {schedule.map((day) => {
            const date = parseISO(day.date);
            const today = isToday(date);
            return (
              <div
                key={day.date}
                className={`p-3 text-center border-r last:border-r-0 ${
                  today ? 'bg-primary-50' : ''
                }`}
              >
                <p className="text-sm text-gray-500">{format(date, 'EEE')}</p>
                <p
                  className={`text-lg font-semibold ${
                    today ? 'text-primary-600' : 'text-gray-900'
                  }`}
                >
                  {format(date, 'd')}
                </p>
              </div>
            );
          })}
        </div>

        {/* Body */}
        <div className="grid grid-cols-7 min-h-[400px]">
          {schedule.map((day) => {
            const date = parseISO(day.date);
            const today = isToday(date);
            return (
              <div
                key={day.date}
                className={`p-2 border-r last:border-r-0 ${
                  today ? 'bg-primary-50/50' : ''
                }`}
              >
                <div className="space-y-1">
                  {day.slots.map((slot) => (
                    <div
                      key={slot.jobId}
                      className="p-2 rounded text-xs"
                      style={{ backgroundColor: slot.jobColor + '20' }}
                    >
                      <div className="flex items-center gap-1 mb-1">
                        <div
                          className="w-2 h-2 rounded-full flex-shrink-0"
                          style={{ backgroundColor: slot.jobColor }}
                        />
                        <span className="font-medium truncate">{slot.jobCode}</span>
                      </div>
                      <p className="text-gray-600">{slot.startTime}</p>
                      <p
                        className={`font-medium ${
                          slot.assignments.length >= slot.minEmployees
                            ? 'text-green-700'
                            : 'text-red-700'
                        }`}
                      >
                        {slot.assignments.length}/{slot.minEmployees}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
