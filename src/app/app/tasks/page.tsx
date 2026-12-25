import { pageTitle } from "@/i18n/page-title";
import { requireOrg } from "@/lib/auth/session";
import { orgDb } from "@/lib/tenancy";
import { TasksView } from "./tasks-view";

export const generateMetadata = pageTitle("nav.tasks");

export default async function TasksPage() {
  const session = await requireOrg();
  const members = await orgDb(session.org.id).membership.findMany({ include: { user: { select: { id: true, name: true } } }, orderBy: { createdAt: "asc" } });
  return <TasksView members={members.map((m) => m.user)} meId={session.user.id} />;
}
