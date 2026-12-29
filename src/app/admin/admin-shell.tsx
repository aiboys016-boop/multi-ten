"use client";

import Link from "next/link";
import { ArrowLeft, ExternalLink, Globe } from "lucide-react";
import { ConsoleShell } from "@/components/app-shell/console-shell";
import type { ShellNotice } from "@/components/app-shell/shell-notice";
import { AdminNav } from "./admin-nav";

interface AdminShellProps {
  brand: { appName: string; logoUrl: string | null };
  user: { name: string; email: string; isSuperAdmin: boolean };
  badgeLabel: string;
  notice?: ShellNotice | null;
  children: React.ReactNode;
}

/** Platform Admin wrapped in the exact same `ConsoleShell` as Seller `/app` */
export function AdminShell({ brand, user, badgeLabel, notice, children }: AdminShellProps) {
  return (
    <ConsoleShell
      mode="admin"
      brand={brand}
      user={user}
      mobileTitle={`${brand.appName} · ${badgeLabel}`}
      notice={notice}
      headerActions={
        <Link prefetch={false}
          href="/bazaar"
          className="hidden items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold text-muted-foreground hover:bg-muted hover:text-foreground md:inline-flex"
        >
          <Globe className="size-3.5" /> Public Bazaar
        </Link>
      }
      nav={(onNavigate) => <AdminNav onNavigate={onNavigate} />}
      sidebarFooter={(onNavigate) => (
        <div className="grid gap-1 text-sm">
          <Link prefetch={false} href="/bazaar" onClick={onNavigate} className="flex items-center gap-2 rounded-md px-3 py-2 text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground">
            <ExternalLink className="size-4" /> Public Bazaar
          </Link>
          <Link prefetch={false} href="/app/store" onClick={onNavigate} className="flex items-center gap-2 rounded-md px-3 py-2 text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground">
            <ArrowLeft className="size-4" /> Back to Seller App
          </Link>
        </div>
      )}
    >
      {children}
    </ConsoleShell>
  );
}
