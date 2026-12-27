import { LayoutDashboard, Settings, Store, Users, type LucideIcon } from "lucide-react";
import type { OrgRole } from "@prisma/client";

export type NavGroupId = "ops" | "account";
export type NavBadgeKey = "inbox" | "store" | "tasks";

export interface NavItem {
  href: string;
  labelKey: string; // key in the "nav" messages namespace
  icon: LucideIcon;
  group: NavGroupId;
  badgeKey?: NavBadgeKey;
  minRole?: OrgRole;
}

export const NAV_GROUPS: { id: NavGroupId; label: string }[] = [
  { id: "ops", label: "Shop & Ops" },
  { id: "account", label: "Account" },
];

// Slim DigiDukaan seller sidebar (campaigns/automations/CRM omitted on Cloudflare build)
export const APP_NAV: NavItem[] = [
  { href: "/app", labelKey: "dashboard", icon: LayoutDashboard, group: "ops" },
  { href: "/app/store", labelKey: "store", icon: Store, group: "ops", badgeKey: "store" },
  { href: "/app/customers", labelKey: "customers", icon: Users, group: "ops" },
  { href: "/app/settings", labelKey: "settings", icon: Settings, group: "account" },
];
