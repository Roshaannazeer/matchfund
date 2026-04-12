import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000/api';

// ── Axios instance ─────────────────────────────────────────────────────────

export const api = axios.create({
  baseURL: BASE_URL,
  timeout: 15_000,
  headers: { 'Content-Type': 'application/json' },
});

// ── Request interceptor: attach access token ───────────────────────────────

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  // Access token lives in memory (imported lazily to avoid SSR issues)
  if (typeof window !== 'undefined') {
    // Dynamic import to break the circular dependency during SSR
    const { useAuthStore } = require('@/store/auth.store');
    const token = useAuthStore.getState().accessToken;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

// ── Response interceptor: auto-refresh on 401 ─────────────────────────────

let _isRefreshing = false;
let _refreshQueue: Array<(token: string) => void> = [];

const processQueue = (token: string) => {
  _refreshQueue.forEach((cb) => cb(token));
  _refreshQueue = [];
};

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const original = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    if (error.response?.status !== 401 || original._retry) {
      return Promise.reject(error);
    }

    // Skip refresh for auth endpoints themselves (avoids infinite loop)
    if (original.url?.includes('/auth/')) {
      return Promise.reject(error);
    }

    if (_isRefreshing) {
      // Queue subsequent 401 requests until refresh resolves
      return new Promise((resolve, reject) => {
        _refreshQueue.push((token) => {
          original.headers.Authorization = `Bearer ${token}`;
          resolve(api(original));
        });
      });
    }

    original._retry   = true;
    _isRefreshing     = true;

    try {
      const refreshToken = localStorage.getItem('refreshToken');
      if (!refreshToken) throw new Error('No refresh token');

      const { data } = await axios.post(`${BASE_URL}/auth/refresh`, { refreshToken });
      const { accessToken, refreshToken: newRefreshToken } = data.data;

      // Persist new tokens
      const { useAuthStore } = require('@/store/auth.store');
      useAuthStore.getState().setAccessToken(accessToken);
      localStorage.setItem('refreshToken', newRefreshToken);

      // Retry queued requests with the new token
      processQueue(accessToken);

      original.headers.Authorization = `Bearer ${accessToken}`;
      return api(original);
    } catch {
      // Refresh failed — force logout
      _refreshQueue = [];
      const { useAuthStore } = require('@/store/auth.store');
      useAuthStore.getState().clearAuth();
      localStorage.removeItem('refreshToken');
      document.cookie = 'isLoggedIn=; max-age=0; path=/';
      window.location.href = '/login';
      return Promise.reject(error);
    } finally {
      _isRefreshing = false;
    }
  }
);

// ── Error helper ───────────────────────────────────────────────────────────

/** Extract a human-readable error message from any axios error. */
export function extractError(err: unknown): string {
  if (axios.isAxiosError(err)) {
    return (
      (err.response?.data as { message?: string })?.message ??
      err.message ??
      'An unexpected error occurred'
    );
  }
  if (err instanceof Error) return err.message;
  return 'An unexpected error occurred';
}
