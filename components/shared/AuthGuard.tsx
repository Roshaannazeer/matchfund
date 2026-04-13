'use client';

/**
 * AuthGuard — client-side protection layer.
 *
 * middleware.ts handles server-side redirects via the `isLoggedIn` cookie.
 * This component handles the client-side hydration gap: on first mount it
 * checks for a stored refreshToken and attempts a silent refresh if the
 * in-memory accessToken is gone (e.g. page reload cleared Zustand state).
 */

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth.store';
import { authService } from '@/services/auth.service';
import type { User } from '@/types';

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const router      = useRouter();
  const accessToken = useAuthStore((s) => s.accessToken);
  const setAuth     = useAuthStore((s) => s.setAuth);
  const clearAuth   = useAuthStore((s) => s.clearAuth);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const init = async () => {
      // Access token already in memory — nothing to do
      if (accessToken) {
        setReady(true);
        return;
      }

      const refreshToken = localStorage.getItem('refreshToken');
      if (!refreshToken) {
        clearAuth();
        router.replace('/login');
        return;
      }

      try {
        const tokens = await authService.refresh(refreshToken);

        // Restore user from localStorage (saved on login/register)
        const raw  = localStorage.getItem('user');
        const user: User | null = raw ? (JSON.parse(raw) as User) : null;

        if (user) {
          setAuth(user, tokens.accessToken);
        } else {
          // Partial restore — no user data, but we have a valid token
          useAuthStore.getState().setAccessToken(tokens.accessToken);
        }

        localStorage.setItem('refreshToken', tokens.refreshToken);
        setReady(true);
      } catch {
        clearAuth();
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('user');
        document.cookie = 'isLoggedIn=; max-age=0; path=/';
        router.replace('/login');
      }
    };

    init();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!ready) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
      </div>
    );
  }

  return <>{children}</>;
}
