import { pageTitle } from "@/i18n/page-title";
import { requireOrg, roleAtLeast } from "@/lib/auth/session";
import { FlowsList } from "./flows-list";

export const generateMetadata = pageTitle("nav.automations");

export default async function AutomationsPage() {
  const session = await requireOrg();
  return <FlowsList canManage={roleAtLeast(session.role, "ADMIN")} />;
}
