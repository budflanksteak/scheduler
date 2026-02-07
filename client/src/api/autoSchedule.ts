import { apiClient } from './client';
import type { AutoScheduleInput, AutoSchedulePreview, PaginatedResponse } from '@worker-scheduler/shared';

export interface AutoScheduleRun {
  id: string;
  startDate: string;
  endDate: string;
  parameters: AutoScheduleInput;
  result: object | null;
  status: 'preview' | 'applied' | 'cancelled';
  createdBy: string;
  createdAt: string;
  appliedAt: string | null;
}

export const autoScheduleApi = {
  run: async (params: AutoScheduleInput): Promise<AutoSchedulePreview> => {
    const response = await apiClient.post('/auto-schedule/run', params);
    return response.data;
  },

  apply: async (runId: string): Promise<void> => {
    await apiClient.post(`/auto-schedule/${runId}/apply`);
  },

  cancel: async (runId: string): Promise<void> => {
    await apiClient.post(`/auto-schedule/${runId}/cancel`);
  },

  getHistory: async (page = 1, pageSize = 20): Promise<PaginatedResponse<AutoScheduleRun>> => {
    const response = await apiClient.get('/auto-schedule/history', {
      params: { page, pageSize },
    });
    return response.data;
  },
};
