import { api } from './api';
import type { AuthResponse, ApiResponse } from '@/types';

export const authService = {
  async register(payload: {
    name: string;
    email: string;
    password: string;
    role: 'founder' | 'investor';
  }): Promise<AuthResponse> {
    const { data } = await api.post<ApiResponse<AuthResponse>>('/auth/register', payload);
    return data.data;
  },

  async login(payload: { email: string; password: string }): Promise<AuthResponse> {
    const { data } = await api.post<ApiResponse<AuthResponse>>('/auth/login', payload);
    return data.data;
  },

  async refresh(refreshToken: string): Promise<{ accessToken: string; refreshToken: string }> {
    const { data } = await api.post<ApiResponse<{ accessToken: string; refreshToken: string }>>(
      '/auth/refresh',
      { refreshToken }
    );
    return data.data;
  },

  async logout(): Promise<void> {
    await api.post('/auth/logout');
  },
};
