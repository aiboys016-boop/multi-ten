import { redirect } from "next/navigation";
import { pageTitle } from "@/i18n/page-title";
import { requireOrg } from "@/lib/auth/session";
import { getBilling } from "@/lib/settings";
import { BillingSettings } from "./billing-settings";

export const generateMetadata = pageTitle("settings.billing");

export default async function BillingPage() {
  await requireOrg("ADMIN");
  if (!(await getBilling()).enabled) redirect("/app/settings");
  return <BillingSettings />;
}
