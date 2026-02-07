import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from 'lucide-react';
import { format, isToday } from 'date-fns';
import { useScheduleStore } from '../stores/scheduleStore';
import { useSchedule } from '../hooks/useSchedule';
import { CalendarDayView } from '../components/calendar/CalendarDayView';
import { CalendarWeekView } from '../components/calendar/CalendarWeekView';
import { CalendarMonthView } from '../components/calendar/CalendarMonthView';
import type { CalendarView } from '@worker-scheduler/shared';

const viewLabels: Record<CalendarView, string> = {
  day: 'Day',
  week: 'Week',
  month: 'Month',
  'multi-month': 'Multi-Month',
};

export function SchedulePage() {
  const { view, currentDate, setView, goToToday, goToPrevious, goToNext } = useScheduleStore();
  const { data: schedule, isLoading } = useSchedule();

  const getTitle = () => {
    switch (view) {
      case 'day':
        return format(currentDate, 'EEEE, MMMM d, yyyy');
      case 'week':
        return format(currentDate, "'Week of' MMMM d, yyyy");
      case 'month':
        return format(currentDate, 'MMMM yyyy');
      case 'multi-month':
        return format(currentDate, 'MMMM yyyy') + ' - ' + format(new Date(currentDate.getFullYear(), currentDate.getMonth() + 2, 1), 'MMMM yyyy');
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900">Schedule</h1>

        <div className="flex items-center gap-2">
          {/* View switcher */}
          <div className="flex rounded-lg border border-gray-200 overflow-hidden">
            {(['day', 'week', 'month'] as CalendarView[]).map((v) => (
              <button
                key={v}
                onClick={() => setView(v)}
                className={`px-3 py-1.5 text-sm font-medium transition-colors ${
                  view === v
                    ? 'bg-primary-600 text-white'
                    : 'bg-white text-gray-600 hover:bg-gray-50'
                }`}
              >
                {viewLabels[v]}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button onClick={goToPrevious} className="btn-ghost p-2">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button onClick={goToNext} className="btn-ghost p-2">
            <ChevronRight className="w-5 h-5" />
          </button>
          <button onClick={goToToday} className="btn-secondary">
            <CalendarIcon className="w-4 h-4 mr-2" />
            Today
          </button>
        </div>
        <h2 className="text-lg font-semibold text-gray-900">{getTitle()}</h2>
      </div>

      {/* Calendar */}
      <div className="card overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center h-96">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
          </div>
        ) : (
          <>
            {view === 'day' && schedule && <CalendarDayView schedule={schedule[0]} />}
            {view === 'week' && schedule && <CalendarWeekView schedule={schedule} />}
            {view === 'month' && schedule && <CalendarMonthView schedule={schedule} currentDate={currentDate} />}
          </>
        )}
      </div>
    </div>
  );
}
