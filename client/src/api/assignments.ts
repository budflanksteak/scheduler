import { apiClient } from './client';
import type { CreateAssignmentInput, UpdateAssignmentInput, AssignmentStatus } from '@worker-scheduler/shared';

export interface Assignment {
  id: string;
  date: string;
  status: AssignmentStatus;
  employee: { id: string; firstName: string; lastName: string };
  job: {
    id: string;
    name: string;
    code: string;
    color: string;
    startTime: string;
    endTime: string;
  };
}

interface ListFilters {
  date?: string;
  startDate?: string;
  endDate?: string;
  employeeId?: string;
  jobId?: string;
  status?: AssignmentStatus;
}

export const assignmentsApi = {
  list: async (filters: ListFilters = {}): Promise<Assignment[]> => {
    const response = await apiClient.get('/assignments', { params: filters });
    return response.data;
  },

  getById: async (id: string): Promise<Assignment> => {
    const response = await apiClient.get(`/assignments/${id}`);
    return response.data;
  },

  create: async (data: CreateAssignmentInput): Promise<Assignment> => {
    const response = await apiClient.post('/assignments', data);
    return response.data;
  },

  batchCreate: async (assignments: CreateAssignmentInput[]): Promise<Assignment[]> => {
    const response = await apiClient.post('/assignments/batch', { assignments });
    return response.data;
  },

  update: async (id: string, data: UpdateAssignmentInput): Promise<Assignment> => {
    const response = await apiClient.patch(`/assignments/${id}`, data);
    return response.data;
  },

  remove: async (id: string): Promise<void> => {
    await apiClient.delete(`/assignments/${id}`);
  },

  batchDelete: async (ids: string[]): Promise<void> => {
    await apiClient.delete('/assignments/batch', { data: { ids } });
  },

  validate: async (employeeId: string, jobId: string, date: string) => {
    const response = await apiClient.post('/validate/assignment', {
      employeeId,
      jobId,
      date,
    });
    return response.data as { valid: boolean; errors: string[] };
  },
};
