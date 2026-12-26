import { Bot, Briefcase, FileText, Inbox, LayoutDashboard, ListTodo, Megaphone, Settings, Store, Users, type LucideIcon } from "lucide-react";
import type { OrgRole } from "@/generated/prisma/client";

export type NavGroupId = "ops" | "customers" | "growth" | "account";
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
  { id: "customers", label: "Customers" },
  { id: "growth", label: "Growth" },
  { id: "account", label: "Account" },
];

// Grouped merchant sidebar following Shopify / Dukaan / Meesho action-oriented IA
export const APP_NAV: NavItem[] = [
  { href: "/app", labelKey: "dashboard", icon: LayoutDashboard, group: "ops" },
  { href: "/app/inbox", labelKey: "inbox", icon: Inbox, group: "ops", badgeKey: "inbox" },
  { href: "/app/store", labelKey: "store", icon: Store, group: "ops", badgeKey: "store" },
  { href: "/app/contacts", labelKey: "contacts", icon: Users, group: "customers" },
  { href: "/app/deals", labelKey: "deals", icon: Briefcase, group: "customers" },
  { href: "/app/tasks", labelKey: "tasks", icon: ListTodo, group: "customers", badgeKey: "tasks" },
  { href: "/app/campaigns", labelKey: "campaigns", icon: Megaphone, group: "growth" },
  { href: "/app/templates", labelKey: "templates", icon: FileText, group: "growth" },
  { href: "/app/automations", labelKey: "automations", icon: Bot, group: "growth" },
  { href: "/app/settings", labelKey: "settings", icon: Settings, group: "account" },
];
