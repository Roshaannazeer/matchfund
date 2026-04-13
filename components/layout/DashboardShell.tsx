'use client';

import { createContext, useContext, useState } from 'react';
import Sidebar from './Sidebar';

// ── Mobile menu context ───────────────────────────────────────────────────────

export const MobileMenuContext = createContext<() => void>(() => {});
export const useMobileMenu = () => useContext(MobileMenuContext);

// ── Shell ─────────────────────────────────────────────────────────────────────

export default function DashboardShell({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      {/* Sidebar — desktop fixed, mobile overlay */}
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* Main content area */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <MobileMenuContext.Provider value={() => setSidebarOpen(true)}>
          {children}
        </MobileMenuContext.Provider>
      </div>
    </div>
  );
}
