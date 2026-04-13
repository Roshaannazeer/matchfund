import type { Metadata } from 'next';
import AuthGuard from '@/components/shared/AuthGuard';
import DashboardShell from '@/components/layout/DashboardShell';

export const metadata: Metadata = { title: { template: '%s | MatchFund', default: 'Dashboard' } };

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard>
      <DashboardShell>{children}</DashboardShell>
    </AuthGuard>
  );
}
