import { create } from 'zustand';
import type { User } from '@/types';

interface AuthState {
  user:            User | null;
  accessToken:     string | null;
  isAuthenticated: boolean;

  // Actions
  setAuth:        (user: User, accessToken: string) => void;
  setAccessToken: (token: string) => void;
  clearAuth:      () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user:            null,
  accessToken:     null,
  isAuthenticated: false,

  setAuth: (user, accessToken) =>
    set({ user, accessToken, isAuthenticated: true }),

  setAccessToken: (accessToken) =>
    set({ accessToken, isAuthenticated: true }),

  clearAuth: () =>
    set({ user: null, accessToken: null, isAuthenticated: false }),
}));

// ── Selectors (stable references) ─────────────────────────────────────────
export const selectUser            = (s: AuthState) => s.user;
export const selectAccessToken     = (s: AuthState) => s.accessToken;
export const selectIsAuthenticated = (s: AuthState) => s.isAuthenticated;
