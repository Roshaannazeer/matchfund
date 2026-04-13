'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, CheckCircle2, AlertCircle, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';

import Topbar from '@/components/layout/Topbar';
import FounderOnboardingWizard from '@/components/forms/FounderOnboardingWizard';
import { useAuthStore } from '@/store/auth.store';
import { profileService } from '@/services/profile.service';
import { formatCurrency } from '@/lib/utils';
import type { FounderProfile, ProfileCompleteness } from '@/types';

// ── Completeness ring ─────────────────────────────────────────────────────────

function CompletenessRing({ score }: { score: number }) {
  const r    = 28;
  const circ = 2 * Math.PI * r;
  const fill = (score / 100) * circ;
  const color =
    score >= 70 ? '#10b981' :
    score >= 40 ? '#f59e0b' :
                  '#ef4444';

  return (
    <div className="relative flex h-20 w-20 items-center justify-center">
      <svg className="-rotate-90" width="80" height="80">
        <circle cx="40" cy="40" r={r} fill="none" stroke="#e2e8f0" strokeWidth="6" />
        <circle
          cx="40" cy="40" r={r} fill="none"
          stroke={color}
          strokeWidth="6"
          strokeDasharray={`${fill} ${circ}`}
          strokeLinecap="round"
          className="ring-animate"
        />
      </svg>
      <span className="absolute text-base font-extrabold text-slate-800 animate-fade-in">{score}%</span>
    </div>
  );
}

// ── Completeness card ─────────────────────────────────────────────────────────

const FOUNDER_FIELD_LABELS: { key: string; label: string }[] = [
  { key: 'startupName',      label: 'Startup name' },
  { key: 'sector',           label: 'Sector' },
  { key: 'stage',            label: 'Stage' },
  { key: 'fundingRequested', label: 'Funding ask' },
  { key: 'location',         label: 'Location' },
  { key: 'bio',              label: 'Bio / pitch' },
  { key: 'pitchDeckURL',     label: 'Pitch deck' },
  { key: 'traction.users',   label: 'User count' },
  { key: 'traction.revenue', label: 'Revenue' },
  { key: 'teamInfo.size',    label: 'Team size' },
];

function CompletenessCard({
  completeness,
  profile,
}: {
  completeness: ProfileCompleteness;
  profile: FounderProfile;
}) {
  const { score, filledFields, totalFields } = completeness;

  const isFilled = (key: string): boolean => {
    const parts = key.split('.');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let val: any = profile;
    for (const p of parts) val = val?.[p];
    if (val === null || val === undefined) return false;
    if (typeof val === 'string') return val.trim().length > 0;
    if (typeof val === 'number') return true;
    return Boolean(val);
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm animate-fade-in-up">
      <div className="flex items-center gap-6">
        <CompletenessRing score={score} />
        <div className="flex-1 min-w-0">
          <h2 className="font-semibold text-slate-900">Profile completeness</h2>
          <p className="text-sm text-slate-500">
            {filledFields} of {totalFields} fields filled
          </p>
          {/* Progress bar */}
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{
                width: `${score}%`,
                backgroundColor:
                  score >= 70 ? '#10b981' :
                  score >= 40 ? '#f59e0b' :
                                '#ef4444',
              }}
            />
          </div>
        </div>
      </div>

      {/* Field checklist */}
      <div className="mt-5 grid grid-cols-2 gap-y-2 gap-x-4 sm:grid-cols-3 lg:grid-cols-5">
        {FOUNDER_FIELD_LABELS.map(({ key, label }) => {
          const done = isFilled(key);
          return (
            <div key={key} className="flex items-center gap-1.5">
              {done ? (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
              ) : (
                <div className="h-3.5 w-3.5 shrink-0 rounded-full border-2 border-slate-300" />
              )}
              <span className={`text-xs ${done ? 'text-slate-600' : 'text-slate-400'}`}>
                {label}
              </span>
            </div>
          );
        })}
      </div>

      {score < 100 && (
        <p className="mt-4 text-xs text-slate-400">
          Complete your profile to improve your match quality.{' '}
          {score < 50 && 'A higher completeness score surfaces you to more investors.'}
        </p>
      )}
    </div>
  );
}

// ── Profile summary (read-only header) ───────────────────────────────────────

function ProfileSummary({ profile }: { profile: FounderProfile }) {
  return (
    <div className="flex flex-wrap items-start gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm animate-fade-in-up" style={{ animationDelay: '50ms' }}>
      <div className="flex-1 min-w-0 grid grid-cols-2 gap-x-8 gap-y-3 sm:grid-cols-3 lg:grid-cols-4">
        {[
          { label: 'Startup',  value: profile.startupName },
          { label: 'Sector',   value: profile.sector },
          { label: 'Stage',    value: profile.stage },
          { label: 'Location', value: profile.location },
          { label: 'Ask',      value: profile.fundingRequested != null ? formatCurrency(profile.fundingRequested) : undefined },
          { label: 'Team',     value: profile.teamInfo?.size != null ? `${profile.teamInfo.size} people` : undefined },
        ].map(({ label, value }) =>
          value ? (
            <div key={label}>
              <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">{label}</p>
              <p className="mt-0.5 text-sm font-medium capitalize text-slate-800">{value}</p>
            </div>
          ) : null,
        )}
      </div>

      <div className="flex shrink-0 flex-col gap-2">
        {profile.website && (
          <a
            href={profile.website}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 text-xs text-indigo-600 hover:underline"
          >
            <ExternalLink className="h-3 w-3" /> Website
          </a>
        )}
        {profile.linkedIn && (
          <a
            href={profile.linkedIn}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 text-xs text-indigo-600 hover:underline"
          >
            <ExternalLink className="h-3 w-3" /> LinkedIn
          </a>
        )}
        {profile.pitchDeckURL && (
          <a
            href={profile.pitchDeckURL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 text-xs text-indigo-600 hover:underline"
          >
            <ExternalLink className="h-3 w-3" /> Pitch deck
          </a>
        )}
      </div>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function FounderProfilePage() {
  const router = useRouter();
  const user   = useAuthStore((s) => s.user);

  const [profile,  setProfile]  = useState<FounderProfile | null>(null);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState<string | null>(null);

  // Access control
  useEffect(() => {
    if (user && user.role !== 'founder') router.replace('/dashboard/matches');
  }, [user, router]);

  useEffect(() => {
    profileService.getFounderProfile()
      .then(setProfile)
      .catch(() => setError('Could not load your profile. Please try again.'))
      .finally(() => setLoading(false));
  }, []);

  if (!user || user.role !== 'founder') return null;

  return (
    <>
      <Topbar title="Founder Profile" />
      <main className="flex-1 overflow-y-auto p-6">
        <div className="mx-auto max-w-3xl space-y-6">

          {/* Error state */}
          {error && (
            <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          {loading ? (
            <div className="flex h-48 items-center justify-center">
              <Loader2 className="h-7 w-7 animate-spin text-indigo-500" />
            </div>
          ) : (
            <>
              {/* Completeness */}
              {profile?.completeness && (
                <CompletenessCard
                  completeness={profile.completeness}
                  profile={profile}
                />
              )}

              {/* Summary row (only when profile exists) */}
              {profile && Object.keys(profile).length > 2 && (
                <ProfileSummary profile={profile} />
              )}

              {/* Editor */}
              <div className="animate-fade-in-up" style={{ animationDelay: '100ms' }}>
                <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-slate-500">
                  {profile ? 'Edit your profile' : 'Create your profile'}
                </h2>
                <FounderOnboardingWizard />
              </div>
            </>
          )}
        </div>
      </main>
    </>
  );
}
