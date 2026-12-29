import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { DEFAULT_LOCALE, isLocale } from "@/i18n/config";
import { loadScopedMessages } from "@/i18n/messages";
import { requireSuperAdmin } from "@/lib/auth/session";
import { demoResetHours, isDemo } from "@/lib/demo/mode";
import { getBranding } from "@/lib/settings";
import { AdminShell } from "./admin-shell";

const ADMIN_NAMESPACES = ["admin", "adminBilling", "adminCoupons", "adminEmails", "adminInvoices", "adminPlans", "adminWorkspaces", "shell", "shellNotice"] as const;

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const session = await requireSuperAdmin();
  const [t, brand, rawLocale] = await Promise.all([getTranslations("admin"), getBranding(), getLocale()]);
  const locale = isLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE;
  const messages = await loadScopedMessages(locale, ADMIN_NAMESPACES);
  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      <AdminShell
        brand={{ appName: brand.appName, logoUrl: brand.logoUrl }}
        user={{ name: session.user.name, email: session.user.email, isSuperAdmin: true }}
        badgeLabel={t("badge")}
        notice={isDemo() ? { kind: "demo", hours: demoResetHours() } : null}
      >
        {children}
      </AdminShell>
    </NextIntlClientProvider>
  );
}
