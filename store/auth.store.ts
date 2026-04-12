import { create } from 'zustand';
import type { User } from '@/types';

interface AuthState {
  user:        User | null;
  accessToken: string | null;

  // Actions
  setAuth:        (user: User, accessToken: string) => void;
  setAccessToken: (token: string) => void;
  clearAuth:      () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user:        null,
  accessToken: null,

  setAuth: (user, accessToken) => set({ user, accessToken }),

  setAccessToken: (accessToken) => set({ accessToken }),

  clearAuth: () => set({ user: null, accessToken: null }),
}));

// ── Selectors (stable references, no recalculation) ───────────────────────
export const selectUser        = (s: AuthState) => s.user;
export const selectAccessToken = (s: AuthState) => s.accessToken;
export const selectIsAuth      = (s: AuthState) => s.accessToken !== null;
