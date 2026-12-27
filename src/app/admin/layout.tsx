import { getTranslations } from "next-intl/server";
import { requireSuperAdmin } from "@/lib/auth/session";
import { demoResetHours, isDemo } from "@/lib/demo/mode";
import { getBranding } from "@/lib/settings";
import { AdminShell } from "./admin-shell";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const session = await requireSuperAdmin();
  const [t, brand] = await Promise.all([getTranslations("admin"), getBranding()]);
  return (
    <AdminShell
      brand={{ appName: brand.appName, logoUrl: brand.logoUrl }}
      user={{ name: session.user.name, email: session.user.email, isSuperAdmin: true }}
      badgeLabel={t("badge")}
      notice={isDemo() ? { kind: "demo", hours: demoResetHours() } : null}
    >
      {children}
    </AdminShell>
  );
}
