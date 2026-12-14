"use client";

import { useState, type ReactNode } from "react";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";

interface AppShellProps {
  userName: string;
  userEmail: string;
  userImage?: string | null;
  children: ReactNode;
}

export function AppShell({ userName, userEmail, userImage, children }: AppShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <div className={`dashboard-shell grid h-dvh w-full grid-cols-1 overflow-hidden bg-surface transition-[grid-template-columns] duration-300 ease-in-out motion-reduce:transition-none ${sidebarCollapsed ? "md:grid-cols-[76px_minmax(0,1fr)]" : "md:grid-cols-[272px_minmax(0,1fr)]"}`}>
      <a href="#main-content" className="sr-only z-[100] rounded-lg bg-white px-4 py-3 font-semibold text-brand-700 shadow-lg focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        Skip to main content
      </a>
      <Sidebar
        open={sidebarOpen}
        collapsed={sidebarCollapsed}
        onClose={() => setSidebarOpen(false)}
        onToggleCollapse={() => setSidebarCollapsed((value) => !value)}
      />

      <div className="dashboard-workspace flex min-h-0 min-w-0 flex-col overflow-hidden">
        <Topbar onMenuClick={() => setSidebarOpen(true)} userName={userName} userEmail={userEmail} userImage={userImage} />

        <div className="flex min-h-0 flex-1 overflow-hidden">
          <main id="main-content" tabIndex={-1} className="min-h-0 min-w-0 flex-1 overflow-y-auto px-4 pb-6 pt-6 sm:px-6 xl:px-8 xl:pb-7 xl:pt-6">{children}</main>

        </div>
      </div>
    </div>
  );
}
