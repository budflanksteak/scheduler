import { apiClient } from './client';
import type { LoginInput, UserPayload, AuthTokens } from '@worker-scheduler/shared';

interface LoginResponse extends AuthTokens {
  user: UserPayload;
}

export const authApi = {
  login: async (data: LoginInput): Promise<LoginResponse> => {
    const response = await apiClient.post('/auth/login', data);
    return response.data;
  },

  refresh: async (): Promise<LoginResponse> => {
    const response = await apiClient.post('/auth/refresh');
    return response.data;
  },

  logout: async (): Promise<void> => {
    await apiClient.post('/auth/logout');
  },

  getMe: async (): Promise<UserPayload> => {
    const response = await apiClient.get('/auth/me');
    return response.data;
  },
};
