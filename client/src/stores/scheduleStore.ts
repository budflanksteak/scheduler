import { create } from 'zustand';
import type { CalendarView } from '@worker-scheduler/shared';
import { startOfWeek, endOfWeek, startOfMonth, endOfMonth, addMonths } from 'date-fns';

interface ScheduleState {
  view: CalendarView;
  currentDate: Date;
  selectedDepartmentId: string | null;
  selectedTeamId: string | null;
  selectedJobId: string | null;

  setView: (view: CalendarView) => void;
  setCurrentDate: (date: Date) => void;
  goToToday: () => void;
  goToPrevious: () => void;
  goToNext: () => void;
  setFilters: (filters: { departmentId?: string | null; teamId?: string | null; jobId?: string | null }) => void;
  getDateRange: () => { start: Date; end: Date };
}

export const useScheduleStore = create<ScheduleState>((set, get) => ({
  view: 'week',
  currentDate: new Date(),
  selectedDepartmentId: null,
  selectedTeamId: null,
  selectedJobId: null,

  setView: (view) => set({ view }),

  setCurrentDate: (currentDate) => set({ currentDate }),

  goToToday: () => set({ currentDate: new Date() }),

  goToPrevious: () => {
    const { view, currentDate } = get();
    const newDate = new Date(currentDate);

    switch (view) {
      case 'day':
        newDate.setDate(newDate.getDate() - 1);
        break;
      case 'week':
        newDate.setDate(newDate.getDate() - 7);
        break;
      case 'month':
        newDate.setMonth(newDate.getMonth() - 1);
        break;
      case 'multi-month':
        newDate.setMonth(newDate.getMonth() - 3);
        break;
    }

    set({ currentDate: newDate });
  },

  goToNext: () => {
    const { view, currentDate } = get();
    const newDate = new Date(currentDate);

    switch (view) {
      case 'day':
        newDate.setDate(newDate.getDate() + 1);
        break;
      case 'week':
        newDate.setDate(newDate.getDate() + 7);
        break;
      case 'month':
        newDate.setMonth(newDate.getMonth() + 1);
        break;
      case 'multi-month':
        newDate.setMonth(newDate.getMonth() + 3);
        break;
    }

    set({ currentDate: newDate });
  },

  setFilters: (filters) => {
    set({
      ...(filters.departmentId !== undefined && { selectedDepartmentId: filters.departmentId }),
      ...(filters.teamId !== undefined && { selectedTeamId: filters.teamId }),
      ...(filters.jobId !== undefined && { selectedJobId: filters.jobId }),
    });
  },

  getDateRange: () => {
    const { view, currentDate } = get();

    switch (view) {
      case 'day':
        return { start: currentDate, end: currentDate };
      case 'week':
        return {
          start: startOfWeek(currentDate, { weekStartsOn: 1 }),
          end: endOfWeek(currentDate, { weekStartsOn: 1 }),
        };
      case 'month':
        return {
          start: startOfMonth(currentDate),
          end: endOfMonth(currentDate),
        };
      case 'multi-month':
        return {
          start: startOfMonth(currentDate),
          end: endOfMonth(addMonths(currentDate, 2)),
        };
    }
  },
}));
