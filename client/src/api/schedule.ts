import { apiClient } from './client';
import type { DaySchedule } from '@worker-scheduler/shared';

export const scheduleApi = {
  getDaySchedule: async (date: string): Promise<DaySchedule> => {
    const response = await apiClient.get(`/schedule/day/${date}`);
    return response.data;
  },

  getWeekSchedule: async (date: string): Promise<DaySchedule[]> => {
    const response = await apiClient.get(`/schedule/week/${date}`);
    return response.data;
  },

  getMonthSchedule: async (year: number, month: number): Promise<DaySchedule[]> => {
    const response = await apiClient.get(`/schedule/month/${year}/${month}`);
    return response.data;
  },

  getRangeSchedule: async (start: string, end: string): Promise<DaySchedule[]> => {
    const response = await apiClient.get('/schedule/range', {
      params: { start, end },
    });
    return response.data;
  },

  getMySchedule: async (start: string, end: string) => {
    const response = await apiClient.get('/schedule/my', {
      params: { start, end },
    });
    return response.data;
  },
};
