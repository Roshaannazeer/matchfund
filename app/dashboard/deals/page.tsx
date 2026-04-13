'use client';

import { useEffect, useState, useCallback } from 'react';
import { toast } from 'sonner';
import {
  Loader2, Briefcase, CheckCircle2, Circle, Plus, Send,
  ChevronRight, ChevronLeft, StickyNote, Flag, DollarSign, Clock,
} from 'lucide-react';

import Topbar from '@/components/layout/Topbar';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select } from '@/components/ui/select';

import { conversationService } from '@/services/conversation.service';
import { dealService } from '@/services/deal.service';
import { extractError } from '@/services/api';
import { formatCurrency, formatDate, cn } from '@/lib/utils';
import type { Conversation, Deal, DealStatus } from '@/types';

// ── Constants ─────────────────────────────────────────────────────────────────

const STATUS_META: Record<DealStatus, { style: string; icon: string; label: string }> = {
  open:        { style: 'bg-blue-50 text-blue-700 border-blue-200 ring-blue-600/10',   icon: '🔵', label: 'Open' },
  negotiating: { style: 'bg-amber-50 text-amber-700 border-amber-200 ring-amber-600/10', icon: '🟡', label: 'Negotiating' },
  closed:      { style: 'bg-emerald-50 text-emerald-700 border-emerald-200 ring-emerald-600/10', icon: '🟢', label: 'Closed' },
  rejected:    { style: 'bg-red-50 text-red-700 border-red-200 ring-red-600/10',       icon: '🔴', label: 'Rejected' },
};

const STATUS_OPTIONS: { value: DealStatus; label: string }[] = [
  { value: 'open',        label: '🔵 Open' },
  { value: 'negotiating', label: '🟡 Negotiating' },
  { value: 'closed',      label: '🟢 Closed' },
  { value: 'rejected',    label: '🔴 Rejected' },
];

// ── Skeleton ──────────────────────────────────────────────────────────────────

function DealSkeleton() {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 space-y-1.5">
          <div className="skeleton-text w-3/4 h-4" />
          <div className="skeleton-text w-1/2 h-3" />
        </div>
        <div className="skeleton h-6 w-20 rounded-full" />
      </div>
      <div className="h-1.5 w-full rounded-full skeleton" />
      <div className="skeleton-text w-1/3 h-3" />
    </div>
  );
}

// ── Sub-components ─────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: DealStatus }) {
  const meta = STATUS_META[status];
  return (
    <span className={cn(
      'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset transition-colors',
      meta.style,
    )}>
      {meta.label}
    </span>
  );
}

function MilestoneProgress({ deal }: { deal: Deal }) {
  const completed = deal.milestones.filter((m) => m.completed).length;
  const total     = deal.milestones.length;
  if (total === 0) return null;
  const pct = total ? (completed / total) * 100 : 0;
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-slate-600">Milestones</span>
        <span className="tabular-nums text-slate-500">{completed}/{total}</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className="h-full rounded-full bg-emerald-500 transition-all duration-700 ease-out"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

// ── Deal list card (compact) ──────────────────────────────────────────────────

function DealListCard({
  deal,
  selected,
  onClick,
}: {
  deal:     Deal;
  selected: boolean;
  onClick:  () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'w-full rounded-xl border p-4 text-left transition-all duration-200 hover:shadow-sm',
        selected
          ? 'border-indigo-300 bg-indigo-50/60 shadow-sm ring-1 ring-indigo-200'
          : 'border-slate-200 bg-white hover:border-slate-300',
      )}
      aria-label={`Deal between ${deal.founderId?.name ?? 'unknown'} and ${deal.investorId?.name ?? 'unknown'}`}
      aria-selected={selected}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-slate-900">
            {deal.founderId?.name ?? '—'} ↔ {deal.investorId?.name ?? '—'}
          </p>
          <p className="mt-0.5 text-xs text-slate-400">
            Opened {formatDate(deal.createdAt)}
          </p>
        </div>
        <StatusBadge status={deal.status} />
      </div>

      <div className="mt-3 space-y-2">
        <MilestoneProgress deal={deal} />
        <div className="flex items-center gap-3 text-xs text-slate-500">
          <span className="flex items-center gap-1">
            <StickyNote className="h-3 w-3" />
            {deal.notes.length} note{deal.notes.length !== 1 ? 's' : ''}
          </span>
          {deal.fundingAmount && (
            <span className="flex items-center gap-1">
              <DollarSign className="h-3 w-3" />
              {formatCurrency(deal.fundingAmount)}
            </span>
          )}
        </div>
      </div>
    </button>
  );
}

// ── Deal detail panel ─────────────────────────────────────────────────────────

function DealDetailPanel({
  deal,
  onUpdated,
}: {
  deal:      Deal;
  onUpdated: (updated: Deal) => void;
}) {
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [noteText,       setNoteText]       = useState('');
  const [addingNote,     setAddingNote]     = useState(false);
  const [milestoneTitle, setMilestoneTitle] = useState('');
  const [addingMs,       setAddingMs]       = useState(false);
  const [togglingMs,     setTogglingMs]     = useState<string | null>(null);
  const [fundingAmt,     setFundingAmt]     = useState(deal.fundingAmount != null ? String(deal.fundingAmount) : '');
  const [valuation,      setValuation]      = useState(deal.valuation != null ? String(deal.valuation) : '');
  const [savingFin,      setSavingFin]      = useState(false);

  // Update status
  const handleStatusChange = async (status: DealStatus) => {
    if (status === deal.status) return;
    setUpdatingStatus(true);
    try {
      const updated = await dealService.update(deal.conversationId, { status });
      onUpdated(updated);
      toast.success(`Status updated to "${status}"`);
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setUpdatingStatus(false);
    }
  };

  // Save financials
  const handleSaveFinancials = async () => {
    const fa  = parseFloat(fundingAmt);
    const val = parseFloat(valuation);
    if (isNaN(fa) && isNaN(val)) {
      toast.error('Enter at least one financial value');
      return;
    }
    setSavingFin(true);
    try {
      const payload: Parameters<typeof dealService.update>[1] = {};
      if (!isNaN(fa))  payload.fundingAmount = fa;
      if (!isNaN(val)) payload.valuation     = val;
      const updated = await dealService.update(deal.conversationId, payload);
      onUpdated(updated);
      toast.success('Financials saved');
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setSavingFin(false);
    }
  };

  // Add note
  const handleAddNote = async () => {
    const text = noteText.trim();
    if (!text) return;
    setAddingNote(true);
    try {
      const updated = await dealService.update(deal.conversationId, { addNotes: [text] });
      onUpdated(updated);
      setNoteText('');
      toast.success('Note added');
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setAddingNote(false);
    }
  };

  // Add milestone
  const handleAddMilestone = async () => {
    const title = milestoneTitle.trim();
    if (!title) return;
    setAddingMs(true);
    try {
      const updated = await dealService.update(deal.conversationId, {
        addMilestones: [{ title }],
      });
      onUpdated(updated);
      setMilestoneTitle('');
      toast.success('Milestone added');
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setAddingMs(false);
    }
  };

  // Toggle milestone
  const handleToggleMilestone = async (id: string, currentlyCompleted: boolean) => {
    setTogglingMs(id);
    try {
      const updated = await dealService.update(deal.conversationId, {
        updateMilestones: [{ id, completed: !currentlyCompleted }],
      });
      onUpdated(updated);
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setTogglingMs(null);
    }
  };

  return (
    <div className="flex flex-col gap-5 animate-fade-in-up">

      {/* Status + financials */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-800">Deal Overview</h3>
            <StatusBadge status={deal.status} />
          </div>
          <p className="mt-1 text-xs text-slate-400">
            {deal.founderId?.name ?? '—'} ↔ {deal.investorId?.name ?? '—'} · Opened {formatDate(deal.createdAt)}
          </p>
        </div>

        <div className="grid gap-5 px-5 py-5 sm:grid-cols-2">
          {/* Status */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-700" id="deal-status-label">Status</label>
            <div className="relative">
              <Select
                value={deal.status}
                onChange={(e) => handleStatusChange(e.target.value as DealStatus)}
                disabled={updatingStatus}
                aria-labelledby="deal-status-label"
              >
                {STATUS_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </Select>
              {updatingStatus && (
                <Loader2 className="absolute right-8 top-1/2 h-3.5 w-3.5 -translate-y-1/2 animate-spin text-indigo-500" />
              )}
            </div>
          </div>

          <div /> {/* spacer for alignment */}

          {/* Funding ask */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-700" id="deal-funding-label">
              <DollarSign className="inline h-3 w-3 mr-1 text-slate-400" />
              Funding Amount (USD)
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">$</span>
              <Input
                value={fundingAmt}
                onChange={(e) => { if (e.target.value === '' || /^\d*\.?\d*$/.test(e.target.value)) setFundingAmt(e.target.value); }}
                placeholder="500000"
                className="pl-6"
                aria-labelledby="deal-funding-label"
              />
            </div>
            {deal.fundingAmount != null && (
              <p className="text-[11px] text-emerald-600 font-medium">{formatCurrency(deal.fundingAmount)}</p>
            )}
          </div>

          {/* Valuation */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-700" id="deal-valuation-label">
              <DollarSign className="inline h-3 w-3 mr-1 text-slate-400" />
              Valuation (USD)
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">$</span>
              <Input
                value={valuation}
                onChange={(e) => { if (e.target.value === '' || /^\d*\.?\d*$/.test(e.target.value)) setValuation(e.target.value); }}
                placeholder="5000000"
                className="pl-6"
                aria-labelledby="deal-valuation-label"
              />
            </div>
            {deal.valuation != null && (
              <p className="text-[11px] text-emerald-600 font-medium">{formatCurrency(deal.valuation)}</p>
            )}
          </div>
        </div>

        <div className="border-t border-slate-100 px-5 py-3 flex justify-end">
          <Button size="sm" onClick={handleSaveFinancials} disabled={savingFin} className="gap-1.5">
            {savingFin ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <DollarSign className="h-3.5 w-3.5" />}
            Save financials
          </Button>
        </div>
      </div>

      {/* Milestones */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-800">
              Milestones
            </h3>
            {deal.milestones.length > 0 && (
              <p className="text-xs text-slate-400 mt-0.5">
                {deal.milestones.filter((m) => m.completed).length} of {deal.milestones.length} completed
              </p>
            )}
          </div>
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-50">
            <Flag className="h-4 w-4 text-slate-400" />
          </div>
        </div>

        <div className="px-5 py-4 space-y-3">
          {deal.milestones.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-4 text-center">
              <Flag className="h-5 w-5 text-slate-300" />
              <p className="text-sm text-slate-400">No milestones yet. Add one below.</p>
            </div>
          ) : (
            <ul className="space-y-2">
              {deal.milestones.map((m) => (
                <li
                  key={m._id}
                  className={cn(
                    'flex items-center gap-3 rounded-lg border px-3 py-2.5 transition-all duration-200',
                    m.completed
                      ? 'border-emerald-100 bg-emerald-50/50'
                      : 'border-slate-100 bg-slate-50 hover:border-slate-200',
                  )}
                >
                  <button
                    onClick={() => handleToggleMilestone(m._id, m.completed)}
                    disabled={togglingMs === m._id}
                    className="shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-full"
                    aria-label={m.completed ? `Mark "${m.title}" incomplete` : `Mark "${m.title}" complete`}
                  >
                    {togglingMs === m._id ? (
                      <Loader2 className="h-4.5 w-4.5 animate-spin text-indigo-500" />
                    ) : m.completed ? (
                      <CheckCircle2 className="h-4.5 w-4.5 text-emerald-500 transition-colors" />
                    ) : (
                      <Circle className="h-4.5 w-4.5 text-slate-300 hover:text-indigo-400 transition-colors" />
                    )}
                  </button>
                  <span className={cn(
                    'flex-1 text-sm transition-colors',
                    m.completed ? 'text-slate-400 line-through' : 'text-slate-800',
                  )}>
                    {m.title}
                  </span>
                  {m.completed && m.completedAt && (
                    <span className="flex items-center gap-1 shrink-0 text-[10px] text-emerald-500">
                      <Clock className="h-2.5 w-2.5" />
                      {formatDate(m.completedAt)}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}

          {/* Add milestone */}
          <div className="flex gap-2 pt-1">
            <Input
              value={milestoneTitle}
              onChange={(e) => setMilestoneTitle(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddMilestone(); } }}
              placeholder="New milestone title…"
              maxLength={200}
              className="flex-1"
              aria-label="New milestone title"
            />
            <Button
              size="sm"
              variant="outline"
              onClick={handleAddMilestone}
              disabled={addingMs || !milestoneTitle.trim()}
              className="shrink-0 gap-1"
              aria-label="Add milestone"
            >
              {addingMs ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
              Add
            </Button>
          </div>
        </div>
      </div>

      {/* Notes */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-800">
              Notes
            </h3>
            {deal.notes.length > 0 && (
              <p className="text-xs text-slate-400 mt-0.5">{deal.notes.length} note{deal.notes.length !== 1 ? 's' : ''}</p>
            )}
          </div>
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-50">
            <StickyNote className="h-4 w-4 text-slate-400" />
          </div>
        </div>

        <div className="px-5 py-4 space-y-3">
          {deal.notes.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-4 text-center">
              <StickyNote className="h-5 w-5 text-slate-300" />
              <p className="text-sm text-slate-400">No notes yet. Add the first one below.</p>
            </div>
          ) : (
            <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
              {deal.notes.map((note, i) => (
                <div
                  key={i}
                  className="flex gap-3 animate-fade-in"
                  style={{ animationDelay: `${i * 30}ms` }}
                >
                  {/* Timeline dot */}
                  <div className="flex flex-col items-center pt-2">
                    <div className="h-2 w-2 rounded-full bg-indigo-400 ring-2 ring-indigo-100" />
                    {i < deal.notes.length - 1 && <div className="w-0.5 flex-1 bg-slate-100 mt-1" />}
                  </div>
                  <div className="flex-1 rounded-lg border border-slate-100 bg-slate-50 px-4 py-3 text-sm text-slate-700 leading-relaxed">
                    {note}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Add note */}
          <div className="flex flex-col gap-2 pt-1">
            <Textarea
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Add a note about this deal…"
              rows={2}
              maxLength={2000}
              className="resize-none"
              aria-label="New deal note"
            />
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-slate-400 tabular-nums">{noteText.length}/2000</span>
              <Button
                size="sm"
                onClick={handleAddNote}
                disabled={addingNote || !noteText.trim()}
                className="gap-1.5"
                aria-label="Add note"
              >
                {addingNote ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                Add note
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function DealsPage() {
  const [deals,         setDeals]       = useState<Deal[]>([]);
  const [conversations, setConvs]       = useState<Conversation[]>([]);
  const [loading,       setLoading]     = useState(true);
  const [opening,       setOpening]     = useState<string | null>(null);
  const [selectedDeal,  setSelectedDeal] = useState<Deal | null>(null);
  const [showDetail,    setShowDetail]  = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const { conversations } = await conversationService.getConversations();
      setConvs(conversations);

      const results = await Promise.allSettled(
        conversations.map((c) => dealService.getDeal(c._id)),
      );
      const loaded: Deal[] = [];
      results.forEach((r) => { if (r.status === 'fulfilled') loaded.push(r.value); });
      setDeals(loaded);

      // Auto-select first deal
      if (loaded.length > 0 && !selectedDeal) setSelectedDeal(loaded[0]);
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const handleDealUpdated = (updated: Deal) => {
    setDeals((prev) => prev.map((d) => d._id === updated._id ? updated : d));
    setSelectedDeal(updated);
  };

  const handleOpenDeal = async (conversationId: string) => {
    setOpening(conversationId);
    try {
      const deal = await dealService.create(conversationId);
      setDeals((prev) => [...prev, deal]);
      setSelectedDeal(deal);
      toast.success('Deal room opened!');
    } catch (err) {
      const msg = extractError(err);
      if (msg.toLowerCase().includes('already exists')) {
        toast.info('Deal already exists for this conversation');
      } else {
        toast.error(msg);
      }
    } finally {
      setOpening(null);
    }
  };

  const dealsConvIds = new Set(deals.map((d) => d.conversationId));
  const withoutDeal  = conversations.filter((c) => !dealsConvIds.has(c._id));

  return (
    <>
      <Topbar title="Deal Rooms" />
      <main className="flex flex-1 overflow-hidden">

        {loading ? (
          <div className="flex flex-1 flex-col lg:flex-row">
            <aside className="w-full lg:w-80 lg:shrink-0 border-r border-slate-200 bg-white p-3 space-y-2">
              {Array.from({ length: 4 }).map((_, i) => <DealSkeleton key={i} />)}
            </aside>
            <div className="flex flex-1 items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
            </div>
          </div>
        ) : (
          <>
            {/* ── Left: Deal list ── */}
            <aside
              className={cn(
                'flex w-full flex-col border-r border-slate-200 bg-white lg:w-80 lg:shrink-0',
                showDetail && 'hidden lg:flex',
              )}
            >
              <div className="border-b border-slate-100 px-4 py-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Active Deals
                  <span className="ml-1.5 text-slate-400">({deals.length})</span>
                </p>
              </div>

              <div className="flex-1 overflow-y-auto p-3 space-y-2">
                {deals.length === 0 && (
                  <p className="px-2 py-4 text-center text-sm text-slate-400">No deals yet.</p>
                )}
                {deals.map((d) => (
                  <DealListCard
                    key={d._id}
                    deal={d}
                    selected={selectedDeal?._id === d._id}
                    onClick={() => { setSelectedDeal(d); setShowDetail(true); }}
                  />
                ))}

                {/* Conversations without a deal */}
                {withoutDeal.length > 0 && (
                  <>
                    <div className="pt-3">
                      <p className="px-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Open a Deal Room
                      </p>
                    </div>
                    {withoutDeal.map((conv) => (
                      <div
                        key={conv._id}
                        className="flex items-center justify-between rounded-xl border border-dashed border-slate-200 bg-slate-50/50 px-4 py-3 transition-colors hover:border-indigo-200 hover:bg-indigo-50/30"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-900">
                            {conv.participants.map((p) => p.name).join(' ↔ ')}
                          </p>
                          <p className="truncate text-xs text-slate-400">
                            {conv.lastMessage ?? 'No messages yet'}
                          </p>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleOpenDeal(conv._id)}
                          disabled={opening === conv._id}
                          className="ml-3 shrink-0"
                          aria-label={`Open deal room for conversation with ${conv.participants.map((p) => p.name).join(' and ')}`}
                        >
                          {opening === conv._id
                            ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            : 'Open'}
                        </Button>
                      </div>
                    ))}
                  </>
                )}

                {/* Complete empty state */}
                {deals.length === 0 && conversations.length === 0 && (
                  <div className="flex flex-col items-center justify-center gap-3 py-12 text-center animate-fade-in">
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50">
                      <Briefcase className="h-7 w-7 text-indigo-400" />
                    </div>
                    <p className="font-semibold text-slate-900">No deals yet</p>
                    <p className="max-w-xs text-sm text-slate-400">
                      Start a conversation with a match first, then open a deal room here.
                    </p>
                  </div>
                )}
              </div>
            </aside>

            {/* ── Right: Deal detail ── */}
            <div
              className={cn(
                'flex flex-1 flex-col overflow-hidden',
                !showDetail && 'hidden lg:flex',
              )}
            >
              {/* Mobile back button */}
              <div className="flex items-center border-b border-slate-100 bg-white px-4 py-3 lg:hidden">
                <button
                  onClick={() => setShowDetail(false)}
                  className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800 transition-colors"
                  aria-label="Back to deals list"
                >
                  <ChevronLeft className="h-4 w-4" /> Back to deals
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5">
                {selectedDeal ? (
                  <DealDetailPanel
                    key={selectedDeal._id}
                    deal={selectedDeal}
                    onUpdated={handleDealUpdated}
                  />
                ) : (
                  <div className="flex h-full flex-col items-center justify-center gap-3 text-center animate-fade-in">
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100">
                      <Briefcase className="h-7 w-7 text-slate-400" />
                    </div>
                    <p className="font-semibold text-slate-900">Select a deal</p>
                    <p className="text-sm text-slate-400">
                      Choose a deal from the list to view its details and manage milestones.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </main>
    </>
  );
}
