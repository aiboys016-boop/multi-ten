"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

interface TabItem {
  href: string;
  key: string;
  adminOnly?: boolean;
  billing?: boolean;
}

const BASIC_TABS: TabItem[] = [
  { href: "/app/settings/organization", key: "organization" },
  { href: "/app/settings/numbers", key: "numbers" },
  { href: "/app/settings/team", key: "team" },
  { href: "/app/settings/billing", key: "billing", adminOnly: true, billing: true },
];

const ADVANCED_TABS: TabItem[] = [
  { href: "/app/settings/ai", key: "ai" },
  { href: "/app/settings/canned", key: "canned" },
  { href: "/app/settings/fields", key: "fields" },
  { href: "/app/settings/pipelines", key: "pipelines" },
  { href: "/app/settings/tags", key: "tags" },
  { href: "/app/settings/developers", key: "developers", adminOnly: true },
];

export function SettingsTabs({ isAdmin, billingEnabled }: { isAdmin: boolean; billingEnabled: boolean }) {
  const t = useTranslations("settings");
  const pathname = usePathname();
  const nav = useRef<HTMLElement>(null);
  const canSee = (tab: TabItem) => (isAdmin || !tab.adminOnly) && (billingEnabled || !tab.billing);
  const basic = BASIC_TABS.filter(canSee);
  const advanced = ADVANCED_TABS.filter(canSee);

  // On narrow screens the tab bar scrolls; keep the current tab visible
  useEffect(() => {
    nav.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [pathname]);

  const renderTab = (tab: TabItem) => {
    const active = pathname === tab.href || pathname.startsWith(`${tab.href}/`);
    return (
      <Link
        key={tab.href}
        href={tab.href}
        aria-current={active ? "page" : undefined}
        className={cn(
          "-mb-px shrink-0 whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium transition-colors",
          active ? "border-primary font-semibold text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
        )}
      >
        {t(tab.key)}
      </Link>
    );
  };

  return (
    <nav ref={nav} className="grid gap-2 border-b pb-0 print:hidden" aria-label="Settings sections">
      <div className="flex items-center gap-1 overflow-x-auto">
        <span className="me-1 shrink-0 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Basics</span>
        {basic.map(renderTab)}
      </div>
      <div className="flex items-center gap-1 overflow-x-auto border-t pt-1">
        <span className="me-1 shrink-0 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">CRM &amp; Advanced</span>
        {advanced.map(renderTab)}
      </div>
    </nav>
  );
}
