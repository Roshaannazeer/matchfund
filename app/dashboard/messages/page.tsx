'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { toast } from 'sonner';
import { Send, Loader2, MessageSquare, Search } from 'lucide-react';

import Topbar from '@/components/layout/Topbar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';

import { conversationService } from '@/services/conversation.service';
import { useAuthStore } from '@/store/auth.store';
import { extractError } from '@/services/api';
import { getInitials, formatRelativeTime, cn } from '@/lib/utils';
import type { Conversation, Message } from '@/types';

// ── Skeleton loaders ──────────────────────────────────────────────────────

function ConversationSkeleton() {
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <div className="skeleton-circle h-9 w-9 shrink-0" />
      <div className="flex-1 space-y-1.5">
        <div className="skeleton-text w-2/3 h-3.5" />
        <div className="skeleton-text w-4/5 h-3" />
      </div>
    </div>
  );
}

function MessageSkeleton({ isOwn }: { isOwn: boolean }) {
  return (
    <div className={cn('flex gap-2.5', isOwn && 'flex-row-reverse')}>
      <div className="skeleton-circle h-7 w-7 shrink-0 self-end" />
      <div className={cn('space-y-1', isOwn ? 'items-end' : 'items-start')}>
        <div className={cn('skeleton h-10', isOwn ? 'w-48' : 'w-56')} style={{ borderRadius: '16px' }} />
      </div>
    </div>
  );
}

// ── Conversation list item ─────────────────────────────────────────────────

function ConversationItem({
  conv,
  currentUserId,
  selected,
  onClick,
}: {
  conv: Conversation;
  currentUserId: string;
  selected: boolean;
  onClick: () => void;
}) {
  const other = conv.participants.find((p) => p._id !== currentUserId);

  return (
    <button
      onClick={onClick}
      className={cn(
        'flex w-full items-center gap-3 px-4 py-3 text-left transition-all duration-200 hover:bg-slate-50',
        selected && 'bg-indigo-50 border-r-2 border-indigo-500'
      )}
      aria-label={`Conversation with ${other?.name ?? 'Unknown'}`}
      aria-selected={selected}
    >
      <Avatar className="h-9 w-9 shrink-0">
        <AvatarFallback>{getInitials(other?.name ?? '?')}</AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <p className={cn(
            'truncate text-sm font-medium',
            selected ? 'text-indigo-900' : 'text-slate-900'
          )}>
            {other?.name ?? 'Unknown'}
          </p>
          {conv.lastMessageAt && (
            <span className="shrink-0 text-[10px] text-slate-400">
              {formatRelativeTime(conv.lastMessageAt)}
            </span>
          )}
        </div>
        <p className="truncate text-xs text-slate-500">
          {conv.lastMessage ?? 'No messages yet'}
        </p>
      </div>
    </button>
  );
}

// ── Date separator ─────────────────────────────────────────────────────────

function DateSeparator({ date }: { date: string }) {
  const d = new Date(date);
  const now = new Date();
  const isToday = d.toDateString() === now.toDateString();
  const isYesterday = d.toDateString() === new Date(now.getTime() - 86400000).toDateString();

  const label = isToday
    ? 'Today'
    : isYesterday
      ? 'Yesterday'
      : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

  return (
    <div className="flex items-center gap-3 py-2">
      <div className="h-px flex-1 bg-slate-200" />
      <span className="text-[10px] font-medium uppercase tracking-wider text-slate-400">{label}</span>
      <div className="h-px flex-1 bg-slate-200" />
    </div>
  );
}

// ── Message bubble ─────────────────────────────────────────────────────────

function MessageBubble({ msg, isOwn, showAvatar }: { msg: Message; isOwn: boolean; showAvatar: boolean }) {
  return (
    <div className={cn('flex gap-2.5 animate-fade-in', isOwn && 'flex-row-reverse')}>
      {showAvatar ? (
        <Avatar className="h-7 w-7 shrink-0 self-end">
          <AvatarFallback className="text-[10px]">
            {getInitials(msg.senderId?.name ?? '?')}
          </AvatarFallback>
        </Avatar>
      ) : (
        <div className="w-7 shrink-0" />
      )}
      <div
        className={cn(
          'max-w-[70%] rounded-2xl px-3.5 py-2.5 text-sm',
          isOwn
            ? 'rounded-br-md bg-indigo-600 text-white'
            : 'rounded-bl-md bg-white text-slate-800 shadow-sm ring-1 ring-slate-100'
        )}
      >
        <p className="leading-relaxed whitespace-pre-wrap">{msg.text}</p>
        <p className={cn(
          'mt-1 text-[10px] tabular-nums',
          isOwn ? 'text-indigo-200' : 'text-slate-400'
        )}>
          {new Date(msg.createdAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
        </p>
      </div>
    </div>
  );
}

// ── Page ───────────────────────────────────────────────────────────────────

export default function MessagesPage() {
  const user = useAuthStore((s) => s.user);

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConv, setActiveConv]       = useState<Conversation | null>(null);
  const [messages, setMessages]           = useState<Message[]>([]);
  const [text, setText]                   = useState('');
  const [loadingConvs, setLoadingConvs]   = useState(true);
  const [loadingMsgs, setLoadingMsgs]     = useState(false);
  const [sending, setSending]             = useState(false);
  const [showMobileChat, setShowMobileChat] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Load conversations
  useEffect(() => {
    conversationService.getConversations()
      .then(({ conversations }) => setConversations(conversations))
      .catch((err) => toast.error(extractError(err)))
      .finally(() => setLoadingConvs(false));
  }, []);

  // Load messages when active conversation changes
  useEffect(() => {
    if (!activeConv) return;
    setLoadingMsgs(true);
    conversationService.getMessages(activeConv._id)
      .then(({ messages }) => setMessages(messages))
      .catch((err) => toast.error(extractError(err)))
      .finally(() => setLoadingMsgs(false));
  }, [activeConv]);

  // Auto-scroll to bottom
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    if (!text.trim() || !activeConv || sending) return;
    const draft = text.trim();
    setText('');
    setSending(true);

    try {
      const msg = await conversationService.sendMessage({
        conversationId: activeConv._id,
        text: draft,
      });
      setMessages((prev) => [...prev, msg]);

      // Update lastMessage in conversation list
      setConversations((prev) =>
        prev.map((c) =>
          c._id === activeConv._id
            ? { ...c, lastMessage: draft, lastMessageAt: new Date().toISOString() }
            : c
        )
      );
    } catch (err) {
      toast.error(extractError(err));
      setText(draft); // restore draft on error
    } finally {
      setSending(false);
    }
  };

  const selectConversation = (conv: Conversation) => {
    setActiveConv(conv);
    setShowMobileChat(true);
  };

  // Group messages by date for date separators
  const getMessageDate = (dateStr: string) => new Date(dateStr).toDateString();

  return (
    <>
      <Topbar title="Messages" />
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar: conversation list */}
        <aside className={cn(
          'flex w-full flex-col border-r border-slate-200 bg-white sm:w-72 sm:shrink-0',
          showMobileChat && 'hidden sm:flex'
        )}>
          <div className="border-b border-slate-100 px-4 py-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Conversations
              {conversations.length > 0 && (
                <span className="ml-1.5 text-slate-400">({conversations.length})</span>
              )}
            </p>
          </div>
          <div className="flex-1 overflow-y-auto" role="listbox" aria-label="Conversations">
            {loadingConvs ? (
              <div className="space-y-0">
                {Array.from({ length: 5 }).map((_, i) => (
                  <ConversationSkeleton key={i} />
                ))}
              </div>
            ) : conversations.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-3 px-4 py-12 text-center animate-fade-in">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50">
                  <MessageSquare className="h-5 w-5 text-indigo-400" />
                </div>
                <p className="text-sm font-medium text-slate-700">No conversations yet</p>
                <p className="text-xs text-slate-400">Start one from the Matches page.</p>
              </div>
            ) : (
              conversations.map((conv) => (
                <ConversationItem
                  key={conv._id}
                  conv={conv}
                  currentUserId={user?._id ?? ''}
                  selected={activeConv?._id === conv._id}
                  onClick={() => selectConversation(conv)}
                />
              ))
            )}
          </div>
        </aside>

        {/* Main: message thread */}
        <div className={cn(
          'flex flex-1 flex-col bg-slate-50',
          !showMobileChat && 'hidden sm:flex'
        )}>
          {!activeConv ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center animate-fade-in">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50">
                <MessageSquare className="h-7 w-7 text-indigo-400" />
              </div>
              <p className="font-semibold text-slate-900">Select a conversation</p>
              <p className="text-sm text-slate-400">Choose from the list on the left to start chatting</p>
            </div>
          ) : (
            <>
              {/* Thread header */}
              <div className="flex items-center gap-3 border-b border-slate-200 bg-white px-5 py-3 shadow-sm">
                {/* Mobile back button */}
                <button
                  onClick={() => setShowMobileChat(false)}
                  className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 sm:hidden transition-colors"
                  aria-label="Back to conversations"
                >
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
                {(() => {
                  const other = activeConv.participants.find((p) => p._id !== user?._id);
                  return (
                    <>
                      <Avatar className="h-8 w-8">
                        <AvatarFallback>{getInitials(other?.name ?? '?')}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{other?.name}</p>
                        <p className="text-xs text-slate-400 capitalize">{other?.role}</p>
                      </div>
                    </>
                  );
                })()}
              </div>

              {/* Messages */}
              <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
                {loadingMsgs ? (
                  <div className="space-y-4 py-4">
                    <MessageSkeleton isOwn={false} />
                    <MessageSkeleton isOwn={true} />
                    <MessageSkeleton isOwn={false} />
                    <MessageSkeleton isOwn={true} />
                  </div>
                ) : messages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center gap-2 py-16 text-center animate-fade-in">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50">
                      <Send className="h-5 w-5 text-indigo-400" />
                    </div>
                    <p className="text-sm font-medium text-slate-700">No messages yet</p>
                    <p className="text-xs text-slate-400">Send the first message to get started!</p>
                  </div>
                ) : (
                  <>
                    {messages.map((msg, i) => {
                      const isOwn = msg.senderId?._id === user?._id;
                      const prevMsg = messages[i - 1];
                      const showDate = !prevMsg || getMessageDate(msg.createdAt) !== getMessageDate(prevMsg.createdAt);
                      const nextMsg = messages[i + 1];
                      const showAvatar = !nextMsg || nextMsg.senderId?._id !== msg.senderId?._id;

                      return (
                        <div key={msg._id}>
                          {showDate && <DateSeparator date={msg.createdAt} />}
                          <MessageBubble msg={msg} isOwn={isOwn} showAvatar={showAvatar} />
                        </div>
                      );
                    })}
                  </>
                )}
                <div ref={bottomRef} />
              </div>

              {/* Composer — fixed at bottom */}
              <div className="shrink-0 border-t border-slate-200 bg-white p-4">
                <div className="flex gap-2">
                  <Input
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Type a message…"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSend();
                      }
                    }}
                    className="flex-1"
                    aria-label="Message input"
                  />
                  <Button
                    onClick={handleSend}
                    disabled={!text.trim() || sending}
                    size="icon"
                    aria-label="Send message"
                  >
                    {sending
                      ? <Loader2 className="h-4 w-4 animate-spin" />
                      : <Send className="h-4 w-4" />}
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}
