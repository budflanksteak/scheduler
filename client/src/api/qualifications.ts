import { apiClient } from './client';
import type { PaginatedResponse, CreateQualificationInput } from '@worker-scheduler/shared';

export interface Qualification {
  id: string;
  name: string;
  code: string;
  description: string | null;
  _count?: { employees: number };
}

export const qualificationsApi = {
  list: async (params = {}): Promise<PaginatedResponse<Qualification>> => {
    const response = await apiClient.get('/qualifications', { params });
    return response.data;
  },

  getById: async (id: string): Promise<Qualification> => {
    const response = await apiClient.get(`/qualifications/${id}`);
    return response.data;
  },

  create: async (data: CreateQualificationInput): Promise<Qualification> => {
    const response = await apiClient.post('/qualifications', data);
    return response.data;
  },

  update: async (id: string, data: Partial<CreateQualificationInput>): Promise<Qualification> => {
    const response = await apiClient.patch(`/qualifications/${id}`, data);
    return response.data;
  },

  remove: async (id: string): Promise<void> => {
    await apiClient.delete(`/qualifications/${id}`);
  },
};
