"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { LogOut, Menu, ShieldCheck, Store } from "lucide-react";
import { Brand } from "@/components/brand";
import { LanguageSwitch } from "@/components/language-switch";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { apiFetch } from "@/lib/client/api-client";
import { cn } from "@/lib/utils";
import { NOTICE_HEIGHT, ShellNoticeBar, type ShellNotice } from "./shell-notice";

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
}

export interface ConsoleShellProps {
  mode: "seller" | "admin";
  brand: { appName: string; logoUrl: string | null };
  user: { name: string; email: string; isSuperAdmin: boolean };
  mobileTitle: string;
  sidebarSlot?: React.ReactNode;
  nav: (onNavigate?: () => void) => React.ReactNode;
  sidebarFooter?: (onNavigate?: () => void) => React.ReactNode;
  headerActions?: React.ReactNode;
  notice?: ShellNotice | null;
  canManageBilling?: boolean;
  fullBleed?: boolean;
  wide?: boolean;
  children: React.ReactNode;
}

/** Shared sidebar + header + mobile drawer shell used identically by `/app` and `/admin` */
export function ConsoleShell({
  mode,
  brand,
  user,
  mobileTitle,
  sidebarSlot,
  nav,
  sidebarFooter,
  headerActions,
  notice,
  canManageBilling = false,
  fullBleed = false,
  wide = false,
  children,
}: ConsoleShellProps) {
  const t = useTranslations("shell");
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  async function signOut() {
    await apiFetch("/api/auth/logout", { method: "POST", body: {} });
    router.replace("/login");
    router.refresh();
  }

  const switchHref = mode === "admin" ? "/app/store" : "/admin";
  const switchLabel = mode === "admin" ? "Seller Console" : t("admin");
  const SwitchIcon = mode === "admin" ? Store : ShieldCheck;

  const sidebar = (onNavigate?: () => void) => (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex h-14 items-center border-b border-sidebar-border px-4 text-sidebar-accent-foreground">
        <Link href={mode === "admin" ? "/admin" : "/app"} onClick={onNavigate}>
          <Brand appName={brand.appName} logoUrl={brand.logoUrl} />
        </Link>
      </div>
      {user.isSuperAdmin && (
        <div className="border-b border-sidebar-border px-3 py-2">
          <div className="grid grid-cols-2 gap-1 rounded-md bg-black/20 p-1 text-xs font-semibold">
            <Link
              href="/app/store"
              onClick={onNavigate}
              className={cn(
                "rounded px-2 py-1.5 text-center transition-colors",
                mode === "seller" ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-sidebar-foreground/75 hover:text-sidebar-accent-foreground",
              )}
            >
              Seller
            </Link>
            <Link
              href="/admin"
              onClick={onNavigate}
              className={cn(
                "rounded px-2 py-1.5 text-center transition-colors",
                mode === "admin" ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-sidebar-foreground/75 hover:text-sidebar-accent-foreground",
              )}
            >
              Admin
            </Link>
          </div>
        </div>
      )}
      {sidebarSlot && <div className="border-b border-sidebar-border p-3">{sidebarSlot}</div>}
      <div className="flex-1 overflow-y-auto">{nav(onNavigate)}</div>
      {sidebarFooter && <div className="border-t border-sidebar-border p-3">{sidebarFooter(onNavigate)}</div>}
    </div>
  );

  return (
    <div className="min-h-screen bg-muted/30 print:bg-white">
      <aside className="fixed inset-y-0 start-0 z-30 hidden w-64 lg:block print:hidden">{sidebar()}</aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-72 p-0 [&>[data-slot=sheet-close]]:text-sidebar-foreground">
          <SheetTitle className="sr-only">{t("menu")}</SheetTitle>
          {sidebar(() => setMobileOpen(false))}
        </SheetContent>
      </Sheet>

      <div className="lg:ps-64 print:ps-0" style={{ "--notice-h": notice ? NOTICE_HEIGHT : "0px" } as React.CSSProperties}>
        {notice && <ShellNoticeBar notice={notice} canManageBilling={canManageBilling} />}
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b bg-background/95 px-4 backdrop-blur sm:px-6 print:hidden">
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setMobileOpen(true)} aria-label={t("openMenu")}>
            <Menu className="size-5" />
          </Button>
          <div className="min-w-0 flex-1 truncate text-sm font-semibold lg:hidden">{mobileTitle}</div>
          <div className="ms-auto flex items-center gap-2">
            {headerActions}
            {user.isSuperAdmin && (
              <Link href={switchHref} className="hidden items-center gap-1.5 rounded-md border border-border bg-white px-2.5 py-1.5 text-xs font-semibold text-foreground hover:bg-muted sm:inline-flex">
                <SwitchIcon className="size-3.5 text-primary" />
                {switchLabel}
              </Link>
            )}
            <LanguageSwitch />
            <DropdownMenu>
              <DropdownMenuTrigger className="rounded-full" aria-label={t("account")}>
                <Avatar className="size-8">
                  <AvatarFallback className="bg-primary/10 text-xs font-bold text-primary">{initials(user.name)}</AvatarFallback>
                </Avatar>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuGroup>
                  <DropdownMenuLabel>
                    <span className="block truncate">{user.name}</span>
                    <span className="block truncate text-xs font-normal text-muted-foreground">{user.email}</span>
                  </DropdownMenuLabel>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                {user.isSuperAdmin && (
                  <DropdownMenuItem onClick={() => router.push(switchHref)} className="sm:hidden">
                    <SwitchIcon className="size-4" />
                    {switchLabel}
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem onClick={signOut}>
                  <LogOut className="size-4" />
                  {t("signOut")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        {fullBleed ? (
          <main className="h-[calc(100dvh-3.5rem-var(--notice-h))]">{children}</main>
        ) : (
          <main className={cn("mx-auto w-full p-4 sm:p-6 lg:p-8 print:p-0", !wide && "max-w-6xl")}>{children}</main>
        )}
      </div>
    </div>
  );
}
