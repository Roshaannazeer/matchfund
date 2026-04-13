import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '@/store/auth.store';

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000/api';

// ── Axios instance ─────────────────────────────────────────────────────────

export const api = axios.create({
  baseURL: BASE_URL,
  timeout: 15_000,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: false,
});

// ── Request interceptor: attach access token ───────────────────────────────

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = useAuthStore.getState().accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  console.log(`[API →] ${config.method?.toUpperCase()} ${config.baseURL}${config.url}`, config.data ?? '');
  return config;
});

// ── Response interceptor: log + silent token refresh on 401 ───────────────

let _isRefreshing = false;
let _pendingQueue: Array<(token: string) => void> = [];

const drainQueue = (token: string) => {
  _pendingQueue.forEach((resolve) => resolve(token));
  _pendingQueue = [];
};

api.interceptors.response.use(
  (res) => {
    console.log(`[API ←] ${res.status} ${res.config.url}`, res.data);
    return res;
  },
  async (error: AxiosError) => {
    console.error(
      `[API ✗] ${error.response?.status ?? 'NET'} ${error.config?.url}`,
      error.response?.data ?? error.message
    );

    const original = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    // Only intercept 401s that haven't been retried yet
    if (error.response?.status !== 401 || original._retry) {
      return Promise.reject(error);
    }

    // Never try to refresh on auth routes (avoids infinite loop)
    if (original.url?.includes('/auth/')) {
      return Promise.reject(error);
    }

    if (_isRefreshing) {
      return new Promise((resolve) => {
        _pendingQueue.push((token) => {
          original.headers.Authorization = `Bearer ${token}`;
          resolve(api(original));
        });
      });
    }

    original._retry = true;
    _isRefreshing   = true;

    try {
      const storedRefresh = typeof window !== 'undefined'
        ? localStorage.getItem('refreshToken')
        : null;

      if (!storedRefresh) throw new Error('No refresh token stored');

      const { data } = await axios.post(`${BASE_URL}/auth/refresh`, {
        refreshToken: storedRefresh,
      });

      const { accessToken, refreshToken: newRefresh } = data.data;

      useAuthStore.getState().setAccessToken(accessToken);
      localStorage.setItem('refreshToken', newRefresh);

      drainQueue(accessToken);

      original.headers.Authorization = `Bearer ${accessToken}`;
      return api(original);
    } catch {
      _pendingQueue = [];
      useAuthStore.getState().clearAuth();
      if (typeof window !== 'undefined') {
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('user');
        document.cookie = 'isLoggedIn=; max-age=0; path=/';
        window.location.href = '/login';
      }
      return Promise.reject(error);
    } finally {
      _isRefreshing = false;
    }
  }
);

// ── Error extraction ───────────────────────────────────────────────────────

export function extractError(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as Record<string, unknown> | undefined;

    // Backend validation errors array: [{ message: '...' }]
    if (Array.isArray(data?.errors) && data.errors.length > 0) {
      const first = (data.errors as Array<{ message?: string }>)[0];
      if (first?.message) return first.message;
    }

    // Standard message field
    if (typeof data?.message === 'string' && data.message) {
      return data.message;
    }

    return err.message ?? 'Something went wrong';
  }
  if (err instanceof Error) return err.message;
  return 'Something went wrong';
}
