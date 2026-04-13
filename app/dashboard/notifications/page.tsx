'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Bell, CheckCheck, Loader2 } from 'lucide-react';

import Topbar from '@/components/layout/Topbar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

import { notificationService } from '@/services/notification.service';
import { useNotificationStore } from '@/store/notification.store';
import { extractError } from '@/services/api';
import { formatRelativeTime, cn } from '@/lib/utils';
import type { Notification } from '@/types';

// ── Type badge ─────────────────────────────────────────────────────────────

const TYPE_STYLES: Record<string, string> = {
  match:   'bg-indigo-100 text-indigo-700',
  message: 'bg-emerald-100 text-emerald-700',
  system:  'bg-slate-100 text-slate-600',
};

function NotificationRow({
  n,
  onMarkRead,
}: {
  n: Notification;
  onMarkRead: (id: string) => void;
}) {
  return (
    <div
      className={cn(
        'flex items-start gap-4 rounded-xl border px-5 py-4 transition-all duration-200',
        n.isRead
          ? 'border-slate-100 bg-white hover:bg-slate-50'
          : 'border-indigo-100 bg-indigo-50/40 hover:bg-indigo-50/60'
      )}
    >
      {/* Unread dot */}
      <div className="mt-1 shrink-0">
        <div
          className={cn(
            'h-2 w-2 rounded-full',
            n.isRead ? 'bg-transparent' : 'bg-indigo-500'
          )}
        />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className={cn('rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide', TYPE_STYLES[n.type] ?? TYPE_STYLES.system)}>
            {n.type}
          </span>
          <span className="text-xs text-slate-400">{formatRelativeTime(n.createdAt)}</span>
        </div>
        <p className="text-sm text-slate-700">{n.message}</p>
      </div>

      {!n.isRead && (
        <button
          onClick={() => onMarkRead(n._id)}
          className="shrink-0 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          title="Mark as read"
        >
          <CheckCheck className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

// ── Page ───────────────────────────────────────────────────────────────────

export default function NotificationsPage() {
  const { notifications, unreadCount, setNotifications, markRead, markAllRead } =
    useNotificationStore();
  const [loading, setLoading]  = useState(true);
  const [marking, setMarking]  = useState(false);

  useEffect(() => {
    notificationService.getNotifications({ limit: 50 })
      .then(({ notifications, unreadCount, pagination }) => {
        setNotifications(notifications, unreadCount, pagination.total);
      })
      .catch((err) => toast.error(extractError(err)))
      .finally(() => setLoading(false));
  }, [setNotifications]);

  const handleMarkRead = async (id: string) => {
    try {
      await notificationService.markAsRead(id);
      markRead(id);
    } catch (err) {
      toast.error(extractError(err));
    }
  };

  const handleMarkAll = async () => {
    setMarking(true);
    try {
      await notificationService.markAllAsRead();
      markAllRead();
      toast.success('All notifications marked as read');
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setMarking(false);
    }
  };

  return (
    <>
      <Topbar title="Notifications" />
      <main className="flex-1 overflow-y-auto p-6">
        {/* Header */}
        <div className="mb-5 flex items-center justify-between">
          <p className="text-sm text-slate-500">
            {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
          </p>
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleMarkAll}
              disabled={marking}
              className="gap-1.5 text-xs"
            >
              {marking
                ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                : <CheckCheck className="h-3.5 w-3.5" />}
              Mark all read
            </Button>
          )}
        </div>

        {/* List */}
        {loading ? (
          <div className="max-w-2xl space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-start gap-4 rounded-xl border border-slate-100 px-5 py-4">
                <div className="skeleton-circle h-2 w-2 mt-1.5 shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="flex items-center gap-2">
                    <div className="skeleton h-4 w-16 rounded-full" />
                    <div className="skeleton-text w-12 h-3" />
                  </div>
                  <div className="skeleton-text w-3/4" />
                </div>
              </div>
            ))}
          </div>
        ) : notifications.length === 0 ? (
          <div className="flex h-64 flex-col items-center justify-center gap-3 text-center animate-fade-in">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100">
              <Bell className="h-7 w-7 text-slate-400" />
            </div>
            <p className="font-semibold text-slate-900">No notifications</p>
            <p className="text-sm text-slate-400">We&apos;ll notify you when something happens.</p>
          </div>
        ) : (
          <div className="max-w-2xl space-y-2">
            {notifications.map((n) => (
              <NotificationRow key={n._id} n={n} onMarkRead={handleMarkRead} />
            ))}
          </div>
        )}
      </main>
    </>
  );
}
