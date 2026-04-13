'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Handshake,
  MessageSquare,
  Briefcase,
  Bell,
  User,
  TrendingUp,
  LogOut,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useNotificationStore } from '@/store/notification.store';
import { useAuthStore } from '@/store/auth.store';
import { authService } from '@/services/auth.service';
import { getInitials } from '@/lib/utils';

const NAV_ITEMS = [
  { label: 'Dashboard',     href: '/dashboard',               icon: LayoutDashboard, exact: true },
  { label: 'Matches',       href: '/dashboard/matches',       icon: Handshake },
  { label: 'Messages',      href: '/dashboard/messages',      icon: MessageSquare },
  { label: 'Deals',         href: '/dashboard/deals',         icon: Briefcase },
  { label: 'Notifications', href: '/dashboard/notifications', icon: Bell },
  { label: 'Profile',       href: '/dashboard/profile',       icon: User },
];

interface SidebarProps {
  open?: boolean;
  onClose?: () => void;
}

export default function Sidebar({ open, onClose }: SidebarProps) {
  const pathname    = usePathname();
  const router      = useRouter();
  const unreadCount = useNotificationStore((s) => s.unreadCount);
  const clearAuth   = useAuthStore((s) => s.clearAuth);
  const user        = useAuthStore((s) => s.user);

  const handleLogout = async () => {
    try { await authService.logout(); } catch { /* best effort */ }
    clearAuth();
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    document.cookie = 'isLoggedIn=; max-age=0; path=/';
    window.location.href = '/login';
  };

  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname.startsWith(href);

  const sidebarContent = (
    <aside className="flex h-full w-60 flex-col border-r border-slate-200 bg-white">

      {/* Brand */}
      <div className="flex h-16 shrink-0 items-center gap-2.5 border-b border-slate-100 px-5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 shadow-sm">
          <TrendingUp className="h-4 w-4 text-white" />
        </div>
        <span className="text-lg font-bold tracking-tight text-slate-900">MatchFund</span>
      </div>

      {/* Nav section label */}
      <div className="px-5 pb-1 pt-5">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">
          Navigation
        </p>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 pb-4">
        {NAV_ITEMS.map(({ label, href, icon: Icon, exact }) => {
          const active    = isActive(href, exact);
          const showBadge = label === 'Notifications' && unreadCount > 0;

          return (
            <Link
              key={href}
              href={href}
              onClick={onClose}
              className={cn(
                'group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200',
                active
                  ? 'bg-indigo-50 text-indigo-700 shadow-sm shadow-indigo-100/50'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              )}
            >
              <Icon
                className={cn(
                  'h-4 w-4 shrink-0 transition-colors',
                  active ? 'text-indigo-600' : 'text-slate-400 group-hover:text-slate-600'
                )}
              />
              <span className="flex-1">{label}</span>
              {showBadge && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-indigo-600 px-1.5 text-[10px] font-bold text-white">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* User info + logout */}
      <div className="shrink-0 border-t border-slate-100 px-3 py-4 space-y-3">
        {/* User identity */}
        {user && (
          <div className="flex items-center gap-3 rounded-lg bg-slate-50 px-3 py-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">
              {getInitials(user.name)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-slate-900">{user.name}</p>
              <p className="truncate text-[10px] capitalize text-slate-500">{user.role}</p>
            </div>
          </div>
        )}

        {/* Logout */}
        <button
          onClick={handleLogout}
          className="group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-red-50 hover:text-red-600"
        >
          <LogOut className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-red-500 transition-colors" />
          <span>Sign out</span>
        </button>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <div className="hidden h-screen w-60 shrink-0 lg:flex">
        {sidebarContent}
      </div>

      {/* Mobile overlay */}
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm drawer-backdrop"
            onClick={onClose}
            aria-hidden="true"
          />
          {/* Drawer */}
          <div className="relative z-50 h-full w-60 shadow-xl drawer-panel">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
