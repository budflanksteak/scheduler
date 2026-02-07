import { apiClient } from './client';
import type { PaginatedResponse, CreateJobInput, DayOfWeek } from '@worker-scheduler/shared';

export interface Job {
  id: string;
  name: string;
  code: string;
  description: string | null;
  startTime: string;
  endTime: string;
  minEmployees: number;
  maxEmployees: number;
  color: string;
  isActive: boolean;
  allowedDays: Array<{ dayOfWeek: DayOfWeek }>;
  qualifications?: Array<{ qualification: { id: string; name: string; code: string }; isRequired: boolean }>;
  _count?: { qualifications: number; assignments: number };
}

export const jobsApi = {
  list: async (params: { isActive?: boolean } = {}): Promise<PaginatedResponse<Job>> => {
    const response = await apiClient.get('/jobs', { params });
    return response.data;
  },

  getById: async (id: string): Promise<Job> => {
    const response = await apiClient.get(`/jobs/${id}`);
    return response.data;
  },

  create: async (data: CreateJobInput): Promise<Job> => {
    const response = await apiClient.post('/jobs', data);
    return response.data;
  },

  update: async (id: string, data: Partial<CreateJobInput>): Promise<Job> => {
    const response = await apiClient.patch(`/jobs/${id}`, data);
    return response.data;
  },

  remove: async (id: string): Promise<void> => {
    await apiClient.delete(`/jobs/${id}`);
  },
};
