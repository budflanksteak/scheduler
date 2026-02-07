import { create } from 'zustand';
import type { UserPayload, Role } from '@worker-scheduler/shared';

interface AuthState {
  user: UserPayload | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  setAuth: (user: UserPayload, accessToken: string) => void;
  clearAuth: () => void;
  hasRole: (role: Role) => boolean;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  accessToken: null,
  isAuthenticated: false,

  setAuth: (user, accessToken) => {
    set({ user, accessToken, isAuthenticated: true });
  },

  clearAuth: () => {
    set({ user: null, accessToken: null, isAuthenticated: false });
  },

  hasRole: (role) => {
    const { user } = get();
    return user?.role === role;
  },
}));
