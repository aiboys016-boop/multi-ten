"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Check, ChevronsUpDown, Plus } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { apiFetch } from "@/lib/client/api-client";
import { cn } from "@/lib/utils";
import { CommandSearch } from "./command-search";
import { ConsoleShell } from "./console-shell";
import { CrmNotifications } from "./crm-notifications";
import { APP_NAV, NAV_GROUPS, type NavBadgeKey } from "./nav";
import type { ShellNotice } from "./shell-notice";

const ROLE_RANK = { AGENT: 1, ADMIN: 2, OWNER: 3 } as const;
type Role = keyof typeof ROLE_RANK;

export interface ShellProps {
  brand: { appName: string; logoUrl: string | null };
  user: { name: string; email: string; isSuperAdmin: boolean };
  org: { id: string; name: string };
  role: Role;
  orgs: { id: string; name: string; role: Role }[];
  badges?: Partial<Record<NavBadgeKey, number>>;
  notice?: ShellNotice | null;
  children: React.ReactNode;
}

function SidebarNav({ role, badges, onNavigate }: { role: Role; badges?: Partial<Record<NavBadgeKey, number>>; onNavigate?: () => void }) {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const visible = APP_NAV.filter((item) => !item.minRole || ROLE_RANK[role] >= ROLE_RANK[item.minRole]);
  return (
    <nav className="grid gap-4 p-3 ps-2">
      {NAV_GROUPS.map((group) => {
        const items = visible.filter((item) => item.group === group.id);
        if (items.length === 0) return null;
        return (
          <div key={group.id} className="grid gap-0.5">
            <p className="px-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-sidebar-foreground/60">
              {group.label}
            </p>
            {items.map((item) => {
              const active = item.href === "/app" ? pathname === "/app" : pathname === item.href || pathname.startsWith(`${item.href}/`);
              const Icon = item.icon;
              const count = item.badgeKey ? (badges?.[item.badgeKey] ?? 0) : 0;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-md border-s-4 px-3 py-2 text-[15px] font-medium transition-colors",
                    active ? "border-sidebar-primary bg-sidebar-accent font-semibold text-sidebar-accent-foreground" : "border-transparent hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
                  )}
                >
                  <Icon className="size-4 shrink-0" />
                  <span className="min-w-0 flex-1 truncate">{t(item.labelKey)}</span>
                  {count > 0 && (
                    <span className={cn("min-w-5 rounded-full px-1.5 text-center text-[11px] leading-5 font-bold tabular-nums", item.badgeKey === "store" ? "bg-[#c4202f] text-white" : "bg-sidebar-primary text-sidebar-primary-foreground")}>
                      {count > 99 ? "99+" : count}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        );
      })}
    </nav>
  );
}

/** Seller `/app` workspace wrapped in the shared `ConsoleShell` */
export function AppShell({ brand, user, org, role, orgs, badges, notice, children }: ShellProps) {
  const t = useTranslations("shell");
  const router = useRouter();
  const pathname = usePathname();
  const fullBleed = pathname.startsWith("/app/inbox") || /^\/app\/automations\/[^/]+$/.test(pathname);
  const wide = pathname.startsWith("/app/deals");

  async function switchOrg(orgId: string) {
    if (orgId === org.id) return;
    const res = await apiFetch("/api/orgs/switch", { body: { orgId } });
    if (res.ok) router.refresh();
  }

  const orgSwitcher = (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex w-full items-center gap-2 rounded-md border border-sidebar-border px-3 py-2 text-left text-[15px] text-sidebar-accent-foreground hover:bg-sidebar-accent">
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{org.name}</span>
          <span className="block text-xs text-sidebar-foreground">{t(`role.${role}`)}</span>
        </span>
        <ChevronsUpDown className="size-4 shrink-0 text-sidebar-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56" align="start">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{t("organizations")}</DropdownMenuLabel>
          {orgs.map((o) => (
            <DropdownMenuItem key={o.id} onClick={() => switchOrg(o.id)}>
              <span className="min-w-0 flex-1 truncate">{o.name}</span>
              {o.id === org.id && <Check className="size-4" />}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => router.push("/onboarding?new=1")}>
          <Plus className="size-4" />
          {t("newOrganization")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return (
    <>
      <CrmNotifications orgId={org.id} />
      <ConsoleShell
        mode="seller"
        brand={brand}
        user={user}
        mobileTitle={org.name}
        sidebarSlot={orgSwitcher}
        nav={(onNavigate) => <SidebarNav role={role} badges={badges} onNavigate={onNavigate} />}
        headerActions={<CommandSearch />}
        notice={notice}
        canManageBilling={ROLE_RANK[role] >= ROLE_RANK.ADMIN}
        fullBleed={fullBleed}
        wide={wide}
      >
        {children}
      </ConsoleShell>
    </>
  );
}
