import { apiClient } from './client';
import type { PaginatedResponse, PaginationInput, CreateEmployeeInput } from '@worker-scheduler/shared';

export interface Employee {
  id: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  hireDate: string | null;
  avatarUrl: string | null;
  isActive: boolean;
  user: { email: string };
  team: { id: string; name: string; department: { id: string; name: string } } | null;
  qualifications: Array<{ qualification: { id: string; name: string; code: string } }>;
  _count?: { qualifications: number };
}

interface ListFilters extends Partial<PaginationInput> {
  departmentId?: string;
  teamId?: string;
  isActive?: boolean;
}

export const employeesApi = {
  list: async (params: ListFilters = {}): Promise<PaginatedResponse<Employee>> => {
    const response = await apiClient.get('/employees', { params });
    return response.data;
  },

  getById: async (id: string): Promise<Employee> => {
    const response = await apiClient.get(`/employees/${id}`);
    return response.data;
  },

  create: async (data: CreateEmployeeInput): Promise<Employee> => {
    const response = await apiClient.post('/employees', data);
    return response.data;
  },

  update: async (id: string, data: Partial<CreateEmployeeInput>): Promise<Employee> => {
    const response = await apiClient.patch(`/employees/${id}`, data);
    return response.data;
  },

  remove: async (id: string): Promise<void> => {
    await apiClient.delete(`/employees/${id}`);
  },

  addUnavailability: async (
    id: string,
    data: { startDate: string; endDate: string; reason?: string }
  ): Promise<void> => {
    await apiClient.post(`/employees/${id}/unavailability`, data);
  },

  removeUnavailability: async (employeeId: string, unavailabilityId: string): Promise<void> => {
    await apiClient.delete(`/employees/${employeeId}/unavailability/${unavailabilityId}`);
  },

  getAssignments: async (id: string, startDate: string, endDate: string) => {
    const response = await apiClient.get(`/employees/${id}/assignments`, {
      params: { startDate, endDate },
    });
    return response.data;
  },

  getCounts: async (id: string) => {
    const response = await apiClient.get(`/employees/${id}/counts`);
    return response.data;
  },
};
