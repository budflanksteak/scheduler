import { useState, useEffect } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { authApi } from '../api/auth';
import { useAuthStore } from '../stores/authStore';
import { useUIStore } from '../stores/uiStore';
import type { LoginInput } from '@worker-scheduler/shared';

export function useAuthInit() {
  const [isLoading, setIsLoading] = useState(true);
  const setAuth = useAuthStore((s) => s.setAuth);
  const clearAuth = useAuthStore((s) => s.clearAuth);

  useEffect(() => {
    const init = async () => {
      try {
        const response = await authApi.refresh();
        setAuth(response.user, response.accessToken);
      } catch {
        clearAuth();
      } finally {
        setIsLoading(false);
      }
    };
    init();
  }, [setAuth, clearAuth]);

  return { isLoading };
}

export function useLogin() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);
  const addToast = useUIStore((s) => s.addToast);

  return useMutation({
    mutationFn: (data: LoginInput) => authApi.login(data),
    onSuccess: (response) => {
      setAuth(response.user, response.accessToken);
      addToast({ type: 'success', message: 'Logged in successfully' });
      navigate('/');
    },
    onError: (error: Error & { response?: { data?: { message?: string } } }) => {
      addToast({
        type: 'error',
        message: error.response?.data?.message || 'Login failed',
      });
    },
  });
}

export function useLogout() {
  const navigate = useNavigate();
  const clearAuth = useAuthStore((s) => s.clearAuth);
  const addToast = useUIStore((s) => s.addToast);

  return useMutation({
    mutationFn: () => authApi.logout(),
    onSuccess: () => {
      clearAuth();
      addToast({ type: 'info', message: 'Logged out' });
      navigate('/login');
    },
    onSettled: () => {
      clearAuth();
    },
  });
}
