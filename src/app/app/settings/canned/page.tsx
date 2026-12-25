import { pageTitle } from "@/i18n/page-title";
import { requireOrg, roleAtLeast } from "@/lib/auth/session";
import { orgDb } from "@/lib/tenancy";
import { CannedManager } from "./canned-manager";

export const generateMetadata = pageTitle("canned.title");

export default async function CannedPage() {
  const session = await requireOrg();
  const items = await orgDb(session.org.id).cannedResponse.findMany({ orderBy: { shortcut: "asc" } });
  return (
    <CannedManager
      initial={items.map(({ id, shortcut, title, body }) => ({ id, shortcut, title, body }))}
      canManage={roleAtLeast(session.role, "ADMIN")}
    />
  );
}
