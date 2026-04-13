'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Topbar from '@/components/layout/Topbar';
import FounderOnboardingWizard from '@/components/forms/FounderOnboardingWizard';
import { useAuthStore } from '@/store/auth.store';

export default function OnboardingPage() {
  const router = useRouter();
  const user   = useAuthStore((s) => s.user);

  // Only founders may access this page
  useEffect(() => {
    if (user && user.role !== 'founder') {
      router.replace('/dashboard/matches');
    }
  }, [user, router]);

  if (!user || user.role !== 'founder') return null;

  return (
    <>
      <Topbar title="Complete Your Profile" />
      <main className="flex-1 overflow-y-auto bg-slate-50 p-6">
        <FounderOnboardingWizard />
      </main>
    </>
  );
}
