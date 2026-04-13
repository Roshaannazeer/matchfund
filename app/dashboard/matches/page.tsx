'use client';

import { useEffect, useState, useCallback } from 'react';
import { toast } from 'sonner';
import {
  RefreshCw, Loader2, MapPin, TrendingUp, MessageSquare,
  SlidersHorizontal, X, Search, Sparkles,
} from 'lucide-react';

import Topbar from '@/components/layout/Topbar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Select } from '@/components/ui/select';

import { matchService, type MatchFilters } from '@/services/match.service';
import { conversationService } from '@/services/conversation.service';
import { useAuthStore } from '@/store/auth.store';
import { extractError } from '@/services/api';
import { formatCurrency, scoreBg, cn } from '@/lib/utils';
import type { Match, FounderProfile, InvestorProfile } from '@/types';

// ── Constants ─────────────────────────────────────────────────────────────────

const SECTOR_OPTIONS = [
  { value: '',          label: 'All sectors' },
  { value: 'fintech',    label: 'Fintech' },
  { value: 'healthtech', label: 'Health Tech' },
  { value: 'edtech',     label: 'EdTech' },
  { value: 'saas',       label: 'SaaS' },
  { value: 'ecommerce',  label: 'E-Commerce' },
  { value: 'ai-ml',      label: 'AI / ML' },
  { value: 'cleantech',  label: 'Clean Tech' },
  { value: 'proptech',   label: 'PropTech' },
  { value: 'legaltech',  label: 'LegalTech' },
  { value: 'deeptech',   label: 'Deep Tech' },
  { value: 'other',      label: 'Other' },
];

const STAGE_OPTIONS = [
  { value: '',         label: 'All stages' },
  { value: 'idea',     label: 'Idea' },
  { value: 'pre-seed', label: 'Pre-Seed' },
  { value: 'seed',     label: 'Seed' },
  { value: 'series-a', label: 'Series A' },
  { value: 'series-b', label: 'Series B' },
  { value: 'growth',   label: 'Growth' },
];

// ── Skeleton card ─────────────────────────────────────────────────────────────

function SkeletonCard() {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 space-y-2">
          <div className="skeleton-text w-3/4 h-4" />
          <div className="skeleton-text w-1/2 h-3" />
        </div>
        <div className="skeleton-circle h-14 w-14 shrink-0" />
      </div>
      <div className="mt-4 space-y-2">
        <div className="skeleton-text w-full" />
        <div className="skeleton-text w-5/6" />
      </div>
      <div className="mt-4 flex gap-2">
        <div className="skeleton h-6 w-16" />
        <div className="skeleton h-6 w-20" />
        <div className="skeleton h-6 w-14" />
      </div>
      <div className="mt-4 space-y-1.5 rounded-lg bg-slate-50 p-3">
        <div className="skeleton-text w-full h-2" />
        <div className="skeleton-text w-full h-2" />
        <div className="skeleton-text w-3/4 h-2" />
      </div>
      <div className="skeleton mt-4 h-8 w-full" />
    </div>
  );
}

// ── Score ring ─────────────────────────────────────────────────────────────────

function ScoreRing({ score }: { score: number }) {
  const r = 20, circ = 2 * Math.PI * r;
  const fill = (score / 100) * circ;
  const color = score >= 70 ? '#10b981' : score >= 40 ? '#f59e0b' : '#ef4444';

  return (
    <div className="relative flex h-14 w-14 items-center justify-center" role="img" aria-label={`Match score: ${score} out of 100`}>
      <svg className="-rotate-90" width="56" height="56">
        <circle cx="28" cy="28" r={r} fill="none" stroke="#e2e8f0" strokeWidth="5" />
        <circle
          cx="28" cy="28" r={r} fill="none"
          stroke={color}
          strokeWidth="5"
          strokeDasharray={`${fill} ${circ}`}
          strokeLinecap="round"
          className="ring-animate"
        />
      </svg>
      <span className="absolute text-xs font-bold text-slate-700">{score}</span>
    </div>
  );
}

// ── Match card ─────────────────────────────────────────────────────────────────

function MatchCard({
  match, role, onStartChat, starting, index,
}: {
  match:      Match;
  role:       'founder' | 'investor';
  onStartChat: (match: Match) => void;
  starting:   boolean;
  index:      number;
}) {
  const profile = role === 'founder'
    ? (match.investorId as InvestorProfile)
    : (match.founderId  as FounderProfile);
  const isFounder = role === 'founder';

  return (
    <Card
      className="flex flex-col hover:shadow-md hover:border-slate-300 animate-fade-in-up"
      style={{ animationDelay: `${Math.min(index * 50, 400)}ms` }}
    >
      <CardHeader className="flex-row items-start justify-between gap-4 pb-3">
        <div className="min-w-0">
          <h3 className="truncate font-semibold text-slate-900">
            {isFounder
              ? (profile as InvestorProfile).firm ?? 'Investor'
              : (profile as FounderProfile).startupName ?? 'Startup'}
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 capitalize">
            {isFounder
              ? (profile as InvestorProfile).industries?.slice(0, 2).join(' · ') ?? '—'
              : `${(profile as FounderProfile).sector ?? '—'} · ${(profile as FounderProfile).stage ?? '—'}`}
          </p>
        </div>
        <ScoreRing score={match.score} />
      </CardHeader>

      <CardContent className="flex flex-1 flex-col gap-3">
        {/* Bio */}
        <p className="line-clamp-2 text-sm leading-relaxed text-slate-600">
          {(profile as FounderProfile).bio ?? 'No bio available.'}
        </p>

        {/* Tags */}
        <div className="flex flex-wrap gap-1.5">
          <span className={cn(
            'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset',
            scoreBg(match.score),
          )}>
            Score {match.score}
          </span>
          {isFounder ? (
            (profile as InvestorProfile).stagePreferences?.slice(0, 2).map((s) => (
              <Badge key={s} variant="secondary" className="text-[11px] capitalize">{s}</Badge>
            ))
          ) : (
            <>
              {match.meta.founderLocation && (
                <Badge variant="secondary" className="gap-1 text-[11px]">
                  <MapPin className="h-2.5 w-2.5" />{match.meta.founderLocation}
                </Badge>
              )}
              <Badge variant="secondary" className="text-[11px]">
                {formatCurrency((profile as FounderProfile).fundingRequested ?? null)}
              </Badge>
            </>
          )}
        </div>

        {/* Score breakdown mini-bars */}
        <div className="space-y-1.5 rounded-lg bg-slate-50 p-3 text-xs text-slate-500">
          {Object.entries(match.breakdown).map(([key, val]) => (
            <div key={key} className="flex items-center gap-2">
              <span className="w-20 shrink-0 capitalize text-slate-600 font-medium">{key.replace('Fit', '')}</span>
              <div className="flex-1 h-1.5 overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-indigo-500 transition-all duration-700 ease-out"
                  style={{ width: `${Math.min(100, (val / 30) * 100)}%` }}
                />
              </div>
              <span className="w-5 text-right font-medium text-slate-700">{val}</span>
            </div>
          ))}
        </div>

        {/* CTA */}
        <Button
          variant="outline"
          size="sm"
          className="mt-auto w-full gap-1.5"
          onClick={() => onStartChat(match)}
          disabled={starting}
          aria-label={`Start conversation with ${isFounder ? (profile as InvestorProfile).firm ?? 'investor' : (profile as FounderProfile).startupName ?? 'startup'}`}
        >
          {starting
            ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
            : <MessageSquare className="h-3.5 w-3.5" />}
          Start Conversation
        </Button>
      </CardContent>
    </Card>
  );
}

// ── Filter panel ──────────────────────────────────────────────────────────────

function FilterPanel({
  filters,
  onChange,
  onApply,
  onClear,
  activeCount,
}: {
  filters:     MatchFilters;
  onChange:    (f: MatchFilters) => void;
  onApply:     () => void;
  onClear:     () => void;
  activeCount: number;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setOpen((o) => !o)}
        className="gap-2"
        aria-label="Toggle match filters"
        aria-expanded={open}
      >
        <SlidersHorizontal className="h-3.5 w-3.5" />
        Filters
        {activeCount > 0 && (
          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-indigo-600 text-[9px] font-bold text-white">
            {activeCount}
          </span>
        )}
      </Button>

      {open && (
        <div className="mt-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm animate-fade-in-up">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {/* Sector */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-700" id="filter-sector-label">Sector</label>
              <Select
                value={filters.sector ?? ''}
                onChange={(e) => onChange({ ...filters, sector: e.target.value || undefined })}
                aria-labelledby="filter-sector-label"
              >
                {SECTOR_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </Select>
            </div>

            {/* Stage */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-700" id="filter-stage-label">Stage</label>
              <Select
                value={filters.stage ?? ''}
                onChange={(e) => onChange({ ...filters, stage: e.target.value || undefined })}
                aria-labelledby="filter-stage-label"
              >
                {STAGE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </Select>
            </div>

            {/* Location */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-700" id="filter-location-label">Location</label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <Input
                  value={filters.location ?? ''}
                  onChange={(e) => onChange({ ...filters, location: e.target.value || undefined })}
                  placeholder="e.g. Berlin"
                  className="pl-8"
                  aria-labelledby="filter-location-label"
                />
              </div>
            </div>

            {/* Min score */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-700" id="filter-score-label">
                Min score
                <span className="ml-1.5 font-normal text-slate-400">
                  ({filters.minScore ?? 0}+)
                </span>
              </label>
              <input
                type="range"
                min="0" max="100" step="5"
                value={filters.minScore ?? 0}
                onChange={(e) =>
                  onChange({ ...filters, minScore: parseInt(e.target.value) || undefined })
                }
                className="w-full accent-indigo-600"
                aria-labelledby="filter-score-label"
              />
              <div className="flex justify-between text-[10px] text-slate-400">
                <span>0</span><span>50</span><span>100</span>
              </div>
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
            <button
              onClick={onClear}
              className="flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700 transition-colors"
              aria-label="Clear all filters"
            >
              <X className="h-3.5 w-3.5" /> Clear all
            </button>
            <Button size="sm" onClick={() => { onApply(); setOpen(false); }}>
              Apply filters
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function MatchesPage() {
  const user = useAuthStore((s) => s.user);
  const role = user?.role as 'founder' | 'investor';

  const [matches,    setMatches]   = useState<Match[]>([]);
  const [loading,    setLoading]   = useState(true);
  const [generating, setGen]       = useState(false);
  const [starting,   setStarting]  = useState<string | null>(null);
  const [filters,    setFilters]   = useState<MatchFilters>({});
  const [applied,    setApplied]   = useState<MatchFilters>({});

  const activeFilterCount = Object.values(applied).filter(Boolean).length;

  const loadMatches = useCallback(async (f: MatchFilters = {}) => {
    setLoading(true);
    try {
      const { matches } = await matchService.getMatches(f);
      setMatches(matches);
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadMatches(); }, [loadMatches]);

  const handleApplyFilters = () => {
    setApplied(filters);
    loadMatches(filters);
  };

  const handleClearFilters = () => {
    const empty: MatchFilters = {};
    setFilters(empty);
    setApplied(empty);
    loadMatches(empty);
  };

  const handleGenerate = async () => {
    setGen(true);
    try {
      const result = await matchService.generate();
      toast.success(
        `${result.matchCount} match${result.matchCount !== 1 ? 'es' : ''} ${result.cached ? 'already up-to-date' : 'generated'}`,
      );
      await loadMatches(applied);
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setGen(false);
    }
  };

  const handleStartChat = async (match: Match) => {
    const counterpartyId = role === 'founder'
      ? match.investorUserId
      : match.founderUserId;

    setStarting(match._id);
    try {
      await conversationService.create({ matchId: match._id, recipientId: counterpartyId });
      toast.success('Conversation started — go to Messages to chat.');
    } catch (err) {
      const msg = extractError(err);
      if (msg.toLowerCase().includes('already exists')) {
        toast.info('Conversation already exists — check Messages.');
      } else {
        toast.error(msg);
      }
    } finally {
      setStarting(null);
    }
  };

  return (
    <>
      <Topbar title="Matches" />
      <main className="flex-1 overflow-y-auto p-6">

        {/* Header row */}
        <div className="mb-5 flex flex-wrap items-start gap-3">
          <div className="flex-1 min-w-0">
            <p className="text-sm text-slate-500">
              {loading ? 'Loading…' : `${matches.length} match${matches.length !== 1 ? 'es' : ''}${activeFilterCount > 0 ? ' (filtered)' : ''}`}
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <FilterPanel
              filters={filters}
              onChange={setFilters}
              onApply={handleApplyFilters}
              onClear={handleClearFilters}
              activeCount={activeFilterCount}
            />
            <Button
              onClick={handleGenerate}
              disabled={generating}
              size="sm"
              variant="outline"
              className="gap-1.5"
              aria-label="Generate new matches"
            >
              {generating
                ? <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Generating…</>
                : <><RefreshCw className="h-3.5 w-3.5" /> Generate Matches</>}
            </Button>
          </div>
        </div>

        {/* Active filter badges */}
        {activeFilterCount > 0 && (
          <div className="mb-4 flex flex-wrap gap-2 animate-fade-in">
            {applied.sector && (
              <span className="flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700 transition-colors hover:bg-indigo-100">
                Sector: {applied.sector}
                <button onClick={() => { const f = { ...filters, sector: undefined }; setFilters(f); setApplied(f); loadMatches(f); }} aria-label="Remove sector filter">
                  <X className="h-3 w-3" />
                </button>
              </span>
            )}
            {applied.stage && (
              <span className="flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700 transition-colors hover:bg-indigo-100">
                Stage: {applied.stage}
                <button onClick={() => { const f = { ...filters, stage: undefined }; setFilters(f); setApplied(f); loadMatches(f); }} aria-label="Remove stage filter">
                  <X className="h-3 w-3" />
                </button>
              </span>
            )}
            {applied.location && (
              <span className="flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700 transition-colors hover:bg-indigo-100">
                Location: {applied.location}
                <button onClick={() => { const f = { ...filters, location: undefined }; setFilters(f); setApplied(f); loadMatches(f); }} aria-label="Remove location filter">
                  <X className="h-3 w-3" />
                </button>
              </span>
            )}
            {applied.minScore != null && applied.minScore > 0 && (
              <span className="flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700 transition-colors hover:bg-indigo-100">
                Min score: {applied.minScore}
                <button onClick={() => { const f = { ...filters, minScore: undefined }; setFilters(f); setApplied(f); loadMatches(f); }} aria-label="Remove min score filter">
                  <X className="h-3 w-3" />
                </button>
              </span>
            )}
          </div>
        )}

        {/* Content */}
        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : matches.length === 0 ? (
          <div className="flex h-64 flex-col items-center justify-center gap-3 text-center animate-fade-in-up">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50">
              {activeFilterCount > 0
                ? <Search className="h-7 w-7 text-indigo-400" />
                : <Sparkles className="h-7 w-7 text-indigo-500" />}
            </div>
            <p className="font-semibold text-slate-900">
              {activeFilterCount > 0 ? 'No matches for these filters' : 'No matches yet'}
            </p>
            <p className="max-w-sm text-sm text-slate-500">
              {activeFilterCount > 0
                ? 'Try adjusting or clearing your filters to see more results.'
                : 'Click "Generate Matches" to find your best investor-founder fits.'}
            </p>
            {activeFilterCount > 0 ? (
              <Button variant="outline" size="sm" onClick={handleClearFilters}>
                Clear filters
              </Button>
            ) : (
              <Button size="sm" onClick={handleGenerate} disabled={generating} className="gap-1.5">
                {generating
                  ? <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Generating…</>
                  : <><Sparkles className="h-3.5 w-3.5" /> Generate Matches</>}
              </Button>
            )}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {matches.map((m, i) => (
              <MatchCard
                key={m._id}
                match={m}
                role={role}
                onStartChat={handleStartChat}
                starting={starting === m._id}
                index={i}
              />
            ))}
          </div>
        )}
      </main>
    </>
  );
}
