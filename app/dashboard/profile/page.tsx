'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth.store';
import { Loader2 } from 'lucide-react';

/**
 * Profile hub — immediately redirects to the role-specific profile page.
 * The sidebar link points here so that /dashboard/profile stays active
 * for both /dashboard/profile/founder and /dashboard/profile/investor.
 */
export default function ProfileHub() {
  const router = useRouter();
  const user   = useAuthStore((s) => s.user);

  useEffect(() => {
    if (!user) return;
    router.replace(
      user.role === 'investor'
        ? '/dashboard/profile/investor'
        : '/dashboard/profile/founder',
    );
  }, [user, router]);

  return (
    <div className="flex h-full items-center justify-center">
      <Loader2 className="h-6 w-6 animate-spin text-indigo-500" />
    </div>
  );
}
