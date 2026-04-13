import type { Metadata } from 'next';
import Link from 'next/link';
import { TrendingUp } from 'lucide-react';

export const metadata: Metadata = { title: 'Sign in to MatchFund' };

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      {/* Subtle grid background */}
      <div
        className="pointer-events-none fixed inset-0 opacity-[0.02]"
        style={{
          backgroundImage:
            'linear-gradient(#6366f1 1px, transparent 1px), linear-gradient(to right, #6366f1 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
        aria-hidden="true"
      />

      {/* Minimal top bar */}
      <div className="relative shrink-0 border-b border-slate-100 bg-white/80 backdrop-blur-sm px-4 py-4 sm:px-6">
        <Link href="/" className="inline-flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 shadow-sm shadow-indigo-200/50">
            <TrendingUp className="h-4 w-4 text-white" />
          </div>
          <span className="text-lg font-bold tracking-tight text-slate-900">MatchFund</span>
        </Link>
      </div>

      {/* Content area */}
      <div className="relative flex flex-1 flex-col items-center justify-center px-4 py-12">
        {/* Tagline above the form */}
        <div className="mb-8 text-center animate-fade-in">
          <p className="text-sm text-slate-500">
            Intelligent matching for founders and investors
          </p>
        </div>

        <div className="animate-fade-in-up w-full flex justify-center">
          {children}
        </div>

        {/* Back to home */}
        <p className="mt-8 text-center text-xs text-slate-400 animate-fade-in">
          <Link href="/" className="underline underline-offset-2 hover:text-slate-600 transition-colors">
            ← Back to homepage
          </Link>
        </p>
      </div>
    </div>
  );
}
