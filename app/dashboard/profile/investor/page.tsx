'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  Loader2, AlertCircle, Check, CheckCircle2, X, Plus, ExternalLink, Save,
} from 'lucide-react';
import { toast } from 'sonner';

import Topbar from '@/components/layout/Topbar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useAuthStore } from '@/store/auth.store';
import { profileService } from '@/services/profile.service';
import { extractError } from '@/services/api';
import { cn, formatCurrency } from '@/lib/utils';
import type {
  InvestorProfile,
  InvestorProfilePayload,
  FounderStage,
  ProfileCompleteness,
} from '@/types';

// ── Constants ─────────────────────────────────────────────────────────────────

const STAGE_OPTIONS: { value: FounderStage; label: string; sub: string }[] = [
  { value: 'idea',     label: 'Idea',     sub: 'Pre-product concept' },
  { value: 'pre-seed', label: 'Pre-Seed', sub: 'Building MVP' },
  { value: 'seed',     label: 'Seed',     sub: 'Initial traction' },
  { value: 'series-a', label: 'Series A', sub: 'Scaling model' },
  { value: 'series-b', label: 'Series B', sub: 'Rapid growth' },
  { value: 'growth',   label: 'Growth',   sub: 'Market leader' },
];

const SUGGESTED_INDUSTRIES = [
  'Fintech', 'Health Tech', 'EdTech', 'SaaS', 'E-Commerce',
  'AI / ML', 'Clean Tech', 'PropTech', 'LegalTech', 'Deep Tech',
  'Biotech', 'Consumer', 'Gaming', 'Cybersecurity', 'Web3',
];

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

const INVESTOR_FIELD_LABELS = [
  { key: 'firm',                label: 'Firm name' },
  { key: 'bio',                 label: 'Bio' },
  { key: 'industries',          label: 'Industries' },
  { key: 'checkSizeRange.min',  label: 'Check min' },
  { key: 'checkSizeRange.max',  label: 'Check max' },
  { key: 'geoPreferences',      label: 'Geography' },
  { key: 'portfolioHighlights', label: 'Portfolio' },
  { key: 'linkedIn',            label: 'LinkedIn' },
];

function CompletenessCard({
  completeness,
  profile,
}: {
  completeness: ProfileCompleteness;
  profile: InvestorProfile;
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
    if (Array.isArray(val)) return val.length > 0;
    return Boolean(val);
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm animate-fade-in-up">
      <div className="flex items-center gap-6">
        <CompletenessRing score={score} />
        <div className="flex-1 min-w-0">
          <h2 className="font-semibold text-slate-900">Profile completeness</h2>
          <p className="text-sm text-slate-500">{filledFields} of {totalFields} fields filled</p>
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

      <div className="mt-5 grid grid-cols-2 gap-y-2 gap-x-4 sm:grid-cols-4">
        {INVESTOR_FIELD_LABELS.map(({ key, label }) => {
          const done = isFilled(key);
          return (
            <div key={key} className="flex items-center gap-1.5">
              {done
                ? <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                : <div className="h-3.5 w-3.5 shrink-0 rounded-full border-2 border-slate-300" />
              }
              <span className={`text-xs ${done ? 'text-slate-600' : 'text-slate-400'}`}>
                {label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Tag input ─────────────────────────────────────────────────────────────────

function TagInput({
  tags,
  onAdd,
  onRemove,
  placeholder,
  maxTags = 20,
  suggestions,
}: {
  tags:         string[];
  onAdd:        (tag: string) => void;
  onRemove:     (tag: string) => void;
  placeholder:  string;
  maxTags?:     number;
  suggestions?: string[];
}) {
  const [val, setVal] = useState('');

  const tryAdd = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed || tags.includes(trimmed) || tags.length >= maxTags) return;
    onAdd(trimmed);
    setVal('');
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      tryAdd(val);
    }
    if (e.key === 'Backspace' && !val && tags.length > 0) {
      onRemove(tags[tags.length - 1]);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex min-h-9 flex-wrap items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2 py-1.5 shadow-sm focus-within:ring-2 focus-within:ring-indigo-500 focus-within:ring-offset-1">
        {tags.map((tag) => (
          <span
            key={tag}
            className="flex items-center gap-1 rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-medium text-indigo-800"
          >
            {tag}
            <button
              type="button"
              onClick={() => onRemove(tag)}
              className="ml-0.5 text-indigo-500 hover:text-indigo-700"
              aria-label={`Remove ${tag}`}
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
        {tags.length < maxTags && (
          <input
            value={val}
            onChange={(e) => setVal(e.target.value)}
            onKeyDown={onKeyDown}
            onBlur={() => tryAdd(val)}
            placeholder={tags.length === 0 ? placeholder : ''}
            className="flex-1 min-w-24 bg-transparent text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
          />
        )}
      </div>

      {/* Suggestions */}
      {suggestions && val.length === 0 && tags.length < maxTags && (
        <div className="flex flex-wrap gap-1.5">
          {suggestions
            .filter((s) => !tags.includes(s))
            .slice(0, 8)
            .map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => onAdd(s)}
                className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-xs text-slate-600 transition-colors hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
              >
                + {s}
              </button>
            ))}
        </div>
      )}

      <p className="text-[11px] text-slate-400">
        Press Enter or comma to add · {tags.length}/{maxTags}
      </p>
    </div>
  );
}

// ── Form state ────────────────────────────────────────────────────────────────

interface InvestorFormState {
  firm:                string;
  bio:                 string;
  website:             string;
  linkedIn:            string;
  industries:          string[];
  stagePreferences:    FounderStage[];
  checkSizeMin:        string;
  checkSizeMax:        string;
  geoPreferences:      string[];
  portfolioHighlights: string[];
}

const EMPTY: InvestorFormState = {
  firm: '', bio: '', website: '', linkedIn: '',
  industries: [], stagePreferences: [], checkSizeMin: '', checkSizeMax: '',
  geoPreferences: [], portfolioHighlights: [],
};

function profileToForm(p: InvestorProfile): InvestorFormState {
  return {
    firm:                p.firm ?? '',
    bio:                 p.bio ?? '',
    website:             p.website ?? '',
    linkedIn:            p.linkedIn ?? '',
    industries:          p.industries ?? [],
    stagePreferences:    (p.stagePreferences ?? []) as FounderStage[],
    checkSizeMin:        p.checkSizeRange?.min != null ? String(p.checkSizeRange.min) : '',
    checkSizeMax:        p.checkSizeRange?.max != null ? String(p.checkSizeRange.max) : '',
    geoPreferences:      p.geoPreferences ?? [],
    portfolioHighlights: p.portfolioHighlights ?? [],
  };
}

function formToPayload(f: InvestorFormState): InvestorProfilePayload {
  const payload: InvestorProfilePayload = {};

  if (f.firm.trim())    payload.firm    = f.firm.trim();
  if (f.bio.trim())     payload.bio     = f.bio.trim();
  if (f.website.trim()) payload.website = f.website.trim();
  if (f.linkedIn.trim()) payload.linkedIn = f.linkedIn.trim();

  if (f.industries.length)       payload.industries       = f.industries;
  if (f.stagePreferences.length) payload.stagePreferences = f.stagePreferences;
  if (f.geoPreferences.length)   payload.geoPreferences   = f.geoPreferences;
  if (f.portfolioHighlights.length) payload.portfolioHighlights = f.portfolioHighlights;

  const min = parseFloat(f.checkSizeMin);
  const max = parseFloat(f.checkSizeMax);
  if (!isNaN(min) || !isNaN(max)) {
    payload.checkSizeRange = {};
    if (!isNaN(min)) payload.checkSizeRange.min = min;
    if (!isNaN(max)) payload.checkSizeRange.max = max;
  }

  return payload;
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function InvestorProfilePage() {
  const router  = useRouter();
  const user    = useAuthStore((s) => s.user);

  const [form,        setForm]       = useState<InvestorFormState>(EMPTY);
  const [profile,     setProfile]    = useState<InvestorProfile | null>(null);
  const [loading,     setLoading]    = useState(true);
  const [saving,      setSaving]     = useState(false);
  const [apiError,    setApiError]   = useState<string | null>(null);
  const [saved,       setSaved]      = useState(false);

  // Access control
  useEffect(() => {
    if (user && user.role !== 'investor') router.replace('/dashboard/matches');
  }, [user, router]);

  // Load existing profile
  useEffect(() => {
    profileService.getInvestorProfile()
      .then((p) => {
        if (p) { setProfile(p); setForm(profileToForm(p)); }
      })
      .catch(() => toast.error('Failed to load profile'))
      .finally(() => setLoading(false));
  }, []);

  const set = (field: keyof InvestorFormState) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [field]: e.target.value }));

  const toggleStage = (stage: FounderStage) =>
    setForm((f) => ({
      ...f,
      stagePreferences: f.stagePreferences.includes(stage)
        ? f.stagePreferences.filter((s) => s !== stage)
        : [...f.stagePreferences, stage],
    }));

  const handleSave = async () => {
    setApiError(null);
    setSaving(true);
    setSaved(false);
    try {
      const payload = formToPayload(form);
      const updated = await profileService.saveInvestorProfile(payload, !!profile);
      setProfile(updated);
      setForm(profileToForm(updated));
      setSaved(true);
      toast.success(profile ? 'Profile updated!' : 'Profile created!');
    } catch (err) {
      const msg = extractError(err);
      setApiError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  if (!user || user.role !== 'investor') return null;

  return (
    <>
      <Topbar title="Investor Profile" />
      <main className="flex-1 overflow-y-auto p-6">
        <div className="mx-auto max-w-3xl space-y-6">

          {loading ? (
            <div className="flex h-48 items-center justify-center">
              <Loader2 className="h-7 w-7 animate-spin text-indigo-500" />
            </div>
          ) : (
            <>
              {/* Completeness */}
              {profile?.completeness && (
                <CompletenessCard completeness={profile.completeness} profile={profile} />
              )}

              {/* API error */}
              {apiError && (
                <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
                  <p className="text-sm text-red-700">{apiError}</p>
                </div>
              )}

              {/* ── Form ── */}
              <div className="rounded-2xl border border-slate-200 bg-white shadow-sm animate-fade-in-up" style={{ animationDelay: '50ms' }}>

                {/* Basic info */}
                <div className="border-b border-slate-100 px-6 py-5">
                  <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
                    Basic Information
                  </h3>
                </div>
                <div className="grid gap-5 px-6 py-6 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="firm">Firm / Fund name</Label>
                    <Input id="firm" value={form.firm} onChange={set('firm')} placeholder="Acme Ventures" maxLength={100} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="website">Website</Label>
                    <Input id="website" type="url" value={form.website} onChange={set('website')} placeholder="https://acmeventures.com" />
                  </div>
                  <div className="col-span-full space-y-1.5">
                    <Label htmlFor="bio">
                      Investment thesis / bio
                      <span className="ml-1 text-slate-400 font-normal text-xs">({form.bio.length}/1000)</span>
                    </Label>
                    <Textarea
                      id="bio"
                      value={form.bio}
                      onChange={set('bio')}
                      placeholder="We invest in early-stage B2B SaaS founders with strong technical teams…"
                      rows={4}
                      maxLength={1000}
                      className="resize-none"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="linkedIn">LinkedIn</Label>
                    <Input id="linkedIn" type="url" value={form.linkedIn} onChange={set('linkedIn')} placeholder="https://linkedin.com/in/you" />
                  </div>
                </div>

                {/* Stage preferences */}
                <div className="border-t border-slate-100 px-6 py-5">
                  <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-slate-500">
                    Stage Preferences
                  </h3>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {STAGE_OPTIONS.map((s) => {
                      const active = form.stagePreferences.includes(s.value);
                      return (
                        <button
                          key={s.value}
                          type="button"
                          onClick={() => toggleStage(s.value)}
                          className={cn(
                            'flex flex-col rounded-xl border-2 p-3 text-left transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500',
                            active
                              ? 'border-indigo-500 bg-indigo-50'
                              : 'border-slate-200 bg-white hover:border-slate-300',
                          )}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-semibold text-slate-900">{s.label}</span>
                            {active && <Check className="h-4 w-4 text-indigo-600" />}
                          </div>
                          <span className="mt-0.5 text-[11px] leading-tight text-slate-500">{s.sub}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Industries */}
                <div className="border-t border-slate-100 px-6 py-5">
                  <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-slate-500">
                    Industries
                  </h3>
                  <TagInput
                    tags={form.industries}
                    onAdd={(t) => setForm((f) => ({ ...f, industries: [...f.industries, t] }))}
                    onRemove={(t) => setForm((f) => ({ ...f, industries: f.industries.filter((x) => x !== t) }))}
                    placeholder="Type an industry and press Enter…"
                    maxTags={10}
                    suggestions={SUGGESTED_INDUSTRIES}
                  />
                </div>

                {/* Check size */}
                <div className="border-t border-slate-100 px-6 py-5">
                  <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-slate-500">
                    Check Size Range (USD)
                  </h3>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="checkMin">Minimum</Label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-400">$</span>
                        <Input
                          id="checkMin"
                          value={form.checkSizeMin}
                          onChange={(e) => {
                            if (e.target.value === '' || /^\d*$/.test(e.target.value))
                              setForm((f) => ({ ...f, checkSizeMin: e.target.value }));
                          }}
                          placeholder="25000"
                          className="pl-6"
                        />
                      </div>
                      {form.checkSizeMin && (
                        <p className="text-[11px] text-slate-400">
                          {formatCurrency(parseFloat(form.checkSizeMin))}
                        </p>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="checkMax">Maximum</Label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-400">$</span>
                        <Input
                          id="checkMax"
                          value={form.checkSizeMax}
                          onChange={(e) => {
                            if (e.target.value === '' || /^\d*$/.test(e.target.value))
                              setForm((f) => ({ ...f, checkSizeMax: e.target.value }));
                          }}
                          placeholder="500000"
                          className="pl-6"
                        />
                      </div>
                      {form.checkSizeMax && (
                        <p className="text-[11px] text-slate-400">
                          {formatCurrency(parseFloat(form.checkSizeMax))}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Geography */}
                <div className="border-t border-slate-100 px-6 py-5">
                  <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-slate-500">
                    Geography Preferences
                  </h3>
                  <TagInput
                    tags={form.geoPreferences}
                    onAdd={(t) => setForm((f) => ({ ...f, geoPreferences: [...f.geoPreferences, t] }))}
                    onRemove={(t) => setForm((f) => ({ ...f, geoPreferences: f.geoPreferences.filter((x) => x !== t) }))}
                    placeholder="e.g. Europe, USA, DACH…"
                    maxTags={20}
                    suggestions={['USA', 'Europe', 'DACH', 'UK', 'Asia', 'LATAM', 'Remote', 'Global']}
                  />
                </div>

                {/* Portfolio highlights */}
                <div className="border-t border-slate-100 px-6 py-5">
                  <h3 className="mb-1 text-sm font-semibold uppercase tracking-wider text-slate-500">
                    Portfolio Highlights
                  </h3>
                  <p className="mb-4 text-xs text-slate-400">
                    Short notes about notable investments — shown to founders.
                  </p>
                  <TagInput
                    tags={form.portfolioHighlights}
                    onAdd={(t) => setForm((f) => ({ ...f, portfolioHighlights: [...f.portfolioHighlights, t] }))}
                    onRemove={(t) => setForm((f) => ({ ...f, portfolioHighlights: f.portfolioHighlights.filter((x) => x !== t) }))}
                    placeholder="e.g. Led Series A for Acme Corp…"
                    maxTags={10}
                  />
                </div>

                {/* Save bar */}
                <div className="flex items-center justify-between border-t border-slate-100 px-6 py-4">
                  {saved && !saving && (
                    <span className="flex items-center gap-1.5 text-sm text-emerald-600">
                      <CheckCircle2 className="h-4 w-4" />
                      Saved successfully
                    </span>
                  )}
                  {!saved && <span />}

                  <Button onClick={handleSave} disabled={saving} className="gap-2">
                    {saving
                      ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving…</>
                      : <><Save className="h-4 w-4" /> {profile ? 'Update profile' : 'Create profile'}</>}
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>
      </main>
    </>
  );
}
