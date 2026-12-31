"use client";

import React, { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AppSidebar } from "./AppSidebar";
import { AppHeader } from "./AppHeader";
import { RoleGuard } from "@/components/common/RoleGuard";
import { getAllowedRoles } from "@/config/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { useHydrated, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

interface DashboardShellProps {
  children: React.ReactNode;
}

export const DashboardShell: React.FC<DashboardShellProps> = ({ children }) => {
  const [collapsed, setCollapsed] = useStore("sidebarCollapsed", false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const hydrated = useHydrated();
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthenticated, status, retry } = useAuth();
  const allowedRoles = getAllowedRoles(pathname);

  useEffect(() => {
    if (status === "out") router.replace("/login");
  }, [status, router]);

  if (status === "error") {
    return (
      <div className="min-h-screen bg-[var(--background)] flex flex-col items-center justify-center gap-3 p-6 text-center">
        <p className="text-sm font-semibold text-[var(--foreground)]">Cannot reach the server or database</p>
        <p className="text-xs text-[var(--muted-foreground)]">Check that the app and the MongoDB service are running.</p>
        <button type="button" onClick={retry} className="px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold">
          Try again
        </button>
      </div>
    );
  }

  // Render only after the session is confirmed and the data has arrived.
  if (!hydrated || !isAuthenticated) {
    return <div className="min-h-screen bg-[var(--background)]" />;
  }

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)] transition-colors">
      <AppSidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((c) => !c)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div
        className={cn(
          "flex flex-col min-h-screen transition-all duration-300 ease-in-out",
          collapsed ? "md:pl-20" : "md:pl-72"
        )}
      >
        <AppHeader
          onOpenMobileMenu={() => setMobileOpen(true)}
          collapsed={collapsed}
          onToggleSidebar={() => setCollapsed((c) => !c)}
        />

        <main className="flex-1 px-3 sm:px-6 md:px-8 py-4 sm:py-6 max-w-7xl w-full mx-auto overflow-x-hidden">
          {allowedRoles ? (
            <RoleGuard allowedRoles={allowedRoles}>{children}</RoleGuard>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
};
