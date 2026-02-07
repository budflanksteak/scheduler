import { apiClient } from './client';
import type { PaginatedResponse, CreateTeamInput } from '@worker-scheduler/shared';

export interface Team {
  id: string;
  name: string;
  isActive: boolean;
  department: { id: string; name: string };
  _count?: { employees: number };
}

export const teamsApi = {
  list: async (params: { departmentId?: string } = {}): Promise<PaginatedResponse<Team>> => {
    const response = await apiClient.get('/teams', { params });
    return response.data;
  },

  getById: async (id: string): Promise<Team> => {
    const response = await apiClient.get(`/teams/${id}`);
    return response.data;
  },

  create: async (data: CreateTeamInput): Promise<Team> => {
    const response = await apiClient.post('/teams', data);
    return response.data;
  },

  update: async (id: string, data: Partial<CreateTeamInput>): Promise<Team> => {
    const response = await apiClient.patch(`/teams/${id}`, data);
    return response.data;
  },

  remove: async (id: string): Promise<void> => {
    await apiClient.delete(`/teams/${id}`);
  },
};
