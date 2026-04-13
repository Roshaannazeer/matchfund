'use client';

import Link from 'next/link';
import { Bell, LogOut, Settings, Menu } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuthStore } from '@/store/auth.store';
import { useNotificationStore } from '@/store/notification.store';
import { useMobileMenu } from '@/components/layout/DashboardShell';
import { authService } from '@/services/auth.service';
import { getInitials } from '@/lib/utils';

interface TopbarProps {
  title: string;
}

export default function Topbar({ title }: TopbarProps) {
  const user        = useAuthStore((s) => s.user);
  const clearAuth   = useAuthStore((s) => s.clearAuth);
  const unreadCount = useNotificationStore((s) => s.unreadCount);
  const openSidebar = useMobileMenu();

  const handleLogout = async () => {
    try { await authService.logout(); } catch { /* best effort */ }
    clearAuth();
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    document.cookie = 'isLoggedIn=; max-age=0; path=/';
    window.location.href = '/login';
  };

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-slate-100 bg-white px-4 shadow-sm lg:px-6">

      {/* Left: hamburger + title */}
      <div className="flex items-center gap-3">
        <button
          onClick={openSidebar}
          className="rounded-md p-1.5 text-slate-500 transition-colors hover:bg-slate-100 lg:hidden"
          aria-label="Open sidebar"
        >
          <Menu className="h-5 w-5" />
        </button>

        <h1 className="text-base font-semibold text-slate-900 sm:text-lg">{title}</h1>
      </div>

      {/* Right: user info + actions */}
      <div className="flex items-center gap-2 sm:gap-3">

        {/* User name + role pill — sm and up */}
        {user && (
          <div className="hidden items-center gap-2 sm:flex">
            <span className="text-sm font-medium text-slate-700">{user.name}</span>
            <Badge
              variant="secondary"
              className="capitalize text-xs"
            >
              {user.role}
            </Badge>
          </div>
        )}

        {/* Notification bell */}
        <Link href="/dashboard/notifications">
          <Button variant="ghost" size="icon" className="relative" aria-label="Notifications">
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-indigo-600 text-[9px] font-bold text-white">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </Button>
        </Link>

        {/* Avatar dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              className="flex items-center gap-2 rounded-full outline-none ring-offset-2 focus-visible:ring-2 focus-visible:ring-indigo-500"
              aria-label="User menu"
            >
              <Avatar className="h-8 w-8">
                <AvatarFallback className="bg-indigo-100 text-xs font-bold text-indigo-700">
                  {getInitials(user?.name ?? 'U')}
                </AvatarFallback>
              </Avatar>
            </button>
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel className="font-normal">
              <p className="text-sm font-semibold text-slate-900">{user?.name}</p>
              <p className="text-xs text-slate-500">{user?.email}</p>
              <span className="mt-1.5 inline-block rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-indigo-700">
                {user?.role}
              </span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/dashboard/profile">
                <Settings className="h-3.5 w-3.5" />
                Profile &amp; Settings
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={handleLogout}
              className="text-red-600 focus:bg-red-50 focus:text-red-700"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
