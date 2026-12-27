import { pageTitle } from "@/i18n/page-title";
import { requireOrg, roleAtLeast } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { OrganizationForm } from "./organization-form";

const CURRENCIES = ["USD", "EUR", "GBP", "INR", "AED", "SAR", "BRL", "MXN", "IDR", "NGN", "PKR", "BDT", "ZAR", "AUD", "CAD", "SGD", "MYR", "TRY", "EGP", "KES"] as const;

export const generateMetadata = pageTitle("settings.organization");

export default async function OrganizationSettingsPage() {
  const session = await requireOrg();
  const org = await db.organization.findUniqueOrThrow({
    where: { id: session.org.id },
    select: { id: true, name: true, timezone: true, currency: true, slug: true },
  });
  return (
    <OrganizationForm
      key={org.id}
      org={{ name: org.name, timezone: org.timezone, currency: org.currency, slug: org.slug }}
      // The runtime's list may use an older alias (Asia/Calcutta); keep the saved zone selectable
      timezones={[...new Set([org.timezone, ...Intl.supportedValuesOf("timeZone")])].sort()}
      currencies={[...CURRENCIES]}
      canEdit={roleAtLeast(session.role, "ADMIN")}
    />
  );
}
