import { pageTitle } from "@/i18n/page-title";
import { requireOrg, roleAtLeast } from "@/lib/auth/session";
import { ensureDefaultPipeline, listPipelines } from "@/lib/crm/pipelines";
import { orgDb } from "@/lib/tenancy";
import { PipelinesManager } from "./pipelines-manager";

export const generateMetadata = pageTitle("pipelines.title");

export default async function PipelinesPage() {
  const session = await requireOrg();
  const tdb = orgDb(session.org.id);
  await ensureDefaultPipeline(tdb, session.org.id);
  return <PipelinesManager initial={await listPipelines(tdb)} canManage={roleAtLeast(session.role, "ADMIN")} />;
}
