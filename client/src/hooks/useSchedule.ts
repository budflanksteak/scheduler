import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { scheduleApi } from '../api/schedule';
import { assignmentsApi } from '../api/assignments';
import { useScheduleStore } from '../stores/scheduleStore';
import { useUIStore } from '../stores/uiStore';
import type { CreateAssignmentInput } from '@worker-scheduler/shared';

export function useSchedule() {
  const { view, currentDate, getDateRange } = useScheduleStore();
  const range = getDateRange();

  const queryKey = ['schedule', view, format(currentDate, 'yyyy-MM-dd')];

  return useQuery({
    queryKey,
    queryFn: async () => {
      switch (view) {
        case 'day':
          return [await scheduleApi.getDaySchedule(format(currentDate, 'yyyy-MM-dd'))];
        case 'week':
          return scheduleApi.getWeekSchedule(format(currentDate, 'yyyy-MM-dd'));
        case 'month':
          return scheduleApi.getMonthSchedule(
            currentDate.getFullYear(),
            currentDate.getMonth() + 1
          );
        case 'multi-month':
          return scheduleApi.getRangeSchedule(
            format(range.start, 'yyyy-MM-dd'),
            format(range.end, 'yyyy-MM-dd')
          );
      }
    },
    staleTime: 1000 * 60 * 2, // 2 minutes
  });
}

export function useMySchedule(startDate: string, endDate: string) {
  return useQuery({
    queryKey: ['my-schedule', startDate, endDate],
    queryFn: () => scheduleApi.getMySchedule(startDate, endDate),
  });
}

export function useCreateAssignment() {
  const queryClient = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);

  return useMutation({
    mutationFn: (data: CreateAssignmentInput) => assignmentsApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['schedule'] });
      addToast({ type: 'success', message: 'Assignment created' });
    },
    onError: (error: Error & { response?: { data?: { message?: string } } }) => {
      addToast({
        type: 'error',
        message: error.response?.data?.message || 'Failed to create assignment',
      });
    },
  });
}

export function useDeleteAssignment() {
  const queryClient = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);

  return useMutation({
    mutationFn: (id: string) => assignmentsApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['schedule'] });
      addToast({ type: 'success', message: 'Assignment removed' });
    },
    onError: () => {
      addToast({ type: 'error', message: 'Failed to remove assignment' });
    },
  });
}

export function useValidateAssignment() {
  return useMutation({
    mutationFn: ({ employeeId, jobId, date }: { employeeId: string; jobId: string; date: string }) =>
      assignmentsApi.validate(employeeId, jobId, date),
  });
}
