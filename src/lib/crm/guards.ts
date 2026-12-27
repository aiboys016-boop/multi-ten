import { ApiError } from "@/lib/api";
import type { OrgDb } from "@/lib/tenancy";

/** Owner / assignee ids must belong to someone in this workspace */
export async function assertMember(tdb: OrgDb, userId: string | null | undefined) {
  if (!userId) return;
  if (!(await tdb.membership.findFirst({ where: { userId }, select: { id: true } }))) throw new ApiError(400, "That person isn't a member of this workspace.");
}

export function isUniqueViolation(err: unknown) {
  return (err as { code?: string }).code === "P2002";
}
