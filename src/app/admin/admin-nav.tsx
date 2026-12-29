"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { Building2, CreditCard, LayoutDashboard, Receipt, Settings, Ticket } from "lucide-react";
import { cn } from "@/lib/utils";

const GROUPS = [
  {
    label: "Platform",
    items: [
      { href: "/admin", key: "overview", icon: LayoutDashboard },
      { href: "/admin/workspaces", key: "workspaces", icon: Building2 },
    ],
  },
  {
    label: "Revenue",
    items: [
      { href: "/admin/plans", key: "plans", icon: CreditCard },
      { href: "/admin/coupons", key: "coupons", icon: Ticket },
      { href: "/admin/invoices", key: "invoices", icon: Receipt },
    ],
  },
  {
    label: "System",
    items: [
      { href: "/admin/settings", key: "settings", icon: Settings },
    ],
  },
] as const;

/** Structured vertical sidebar for Super Admin matching the seller `/app` layout */
export function AdminNav({ onNavigate }: { onNavigate?: () => void }) {
  const t = useTranslations("admin");
  const pathname = usePathname();
  return (
    <nav className="grid gap-4 p-3 ps-2" aria-label="Admin navigation">
      {GROUPS.map((group) => (
        <div key={group.label} className="grid gap-0.5">
          <p className="px-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-sidebar-foreground/60">
            {group.label}
          </p>
          {group.items.map(({ href, key, icon: Icon }) => {
            const active = href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`);
            const label = key === "workspaces" ? "Shops & Workspaces" : t(key);
            return (
              <Link prefetch={false}
                key={href}
                href={href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-md border-s-4 px-3 py-2 text-[15px] font-medium transition-colors",
                  active
                    ? "border-sidebar-primary bg-sidebar-accent font-semibold text-sidebar-accent-foreground"
                    : "border-transparent text-sidebar-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
                )}
              >
                <Icon className="size-4 shrink-0" />
                <span className="truncate">{label}</span>
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
