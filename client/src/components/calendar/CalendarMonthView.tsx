import {
  format,
  parseISO,
  isToday,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameMonth,
} from 'date-fns';
import type { DaySchedule } from '@worker-scheduler/shared';

interface CalendarMonthViewProps {
  schedule: DaySchedule[];
  currentDate: Date;
}

export function CalendarMonthView({ schedule, currentDate }: CalendarMonthViewProps) {
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const calendarStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });

  const days = eachDayOfInterval({ start: calendarStart, end: calendarEnd });

  // Create a map for quick lookup
  const scheduleMap = new Map(schedule.map((s) => [s.date, s]));

  return (
    <div>
      {/* Header */}
      <div className="grid grid-cols-7 border-b border-gray-200">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => (
          <div
            key={day}
            className="p-2 text-center text-sm font-medium text-gray-500"
          >
            {day}
          </div>
        ))}
      </div>

      {/* Days grid */}
      <div className="grid grid-cols-7">
        {days.map((day) => {
          const dateStr = format(day, 'yyyy-MM-dd');
          const daySchedule = scheduleMap.get(dateStr);
          const today = isToday(day);
          const inMonth = isSameMonth(day, currentDate);

          // Calculate staffing status
          let understaffed = 0;
          let totalSlots = 0;
          if (daySchedule) {
            daySchedule.slots.forEach((slot) => {
              totalSlots++;
              if (slot.assignments.length < slot.minEmployees) {
                understaffed++;
              }
            });
          }

          return (
            <div
              key={dateStr}
              className={`min-h-[100px] p-2 border-b border-r border-gray-200 ${
                !inMonth ? 'bg-gray-50' : ''
              } ${today ? 'bg-primary-50' : ''}`}
            >
              <p
                className={`text-sm font-medium mb-1 ${
                  today
                    ? 'text-primary-600'
                    : inMonth
                    ? 'text-gray-900'
                    : 'text-gray-400'
                }`}
              >
                {format(day, 'd')}
              </p>

              {daySchedule && totalSlots > 0 && (
                <div className="space-y-1">
                  {/* Staffing indicator */}
                  <div
                    className={`w-full h-1.5 rounded-full ${
                      understaffed === 0
                        ? 'bg-green-400'
                        : understaffed === totalSlots
                        ? 'bg-red-400'
                        : 'bg-yellow-400'
                    }`}
                  />

                  {/* Summary */}
                  <p className="text-xs text-gray-500">
                    {totalSlots} job{totalSlots !== 1 ? 's' : ''}
                    {understaffed > 0 && (
                      <span className="text-red-600 ml-1">
                        ({understaffed} need staff)
                      </span>
                    )}
                  </p>

                  {/* Job dots */}
                  <div className="flex flex-wrap gap-1">
                    {daySchedule.slots.slice(0, 5).map((slot) => (
                      <div
                        key={slot.jobId}
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: slot.jobColor }}
                        title={`${slot.jobName}: ${slot.assignments.length}/${slot.minEmployees}`}
                      />
                    ))}
                    {daySchedule.slots.length > 5 && (
                      <span className="text-xs text-gray-400">
                        +{daySchedule.slots.length - 5}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
