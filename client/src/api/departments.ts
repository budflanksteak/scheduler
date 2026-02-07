import { apiClient } from './client';
import type { PaginatedResponse, CreateDepartmentInput } from '@worker-scheduler/shared';

export interface Department {
  id: string;
  name: string;
  color: string;
  isActive: boolean;
  teams?: Array<{ id: string; name: string }>;
  _count?: { teams: number };
}

export const departmentsApi = {
  list: async (params = {}): Promise<PaginatedResponse<Department>> => {
    const response = await apiClient.get('/departments', { params });
    return response.data;
  },

  getById: async (id: string): Promise<Department> => {
    const response = await apiClient.get(`/departments/${id}`);
    return response.data;
  },

  create: async (data: CreateDepartmentInput): Promise<Department> => {
    const response = await apiClient.post('/departments', data);
    return response.data;
  },

  update: async (id: string, data: Partial<CreateDepartmentInput>): Promise<Department> => {
    const response = await apiClient.patch(`/departments/${id}`, data);
    return response.data;
  },

  remove: async (id: string): Promise<void> => {
    await apiClient.delete(`/departments/${id}`);
  },
};
