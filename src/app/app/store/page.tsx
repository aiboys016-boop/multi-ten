import { requireOrg } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { StoreDashboard } from "./store-dashboard";

export const dynamic = "force-dynamic";

export default async function StorePage() {
  const session = await requireOrg("AGENT");
  const store = await db.store.findUnique({
    where: { orgId: session.org.id },
    include: {
      categories: { orderBy: { name: "asc" }, include: { _count: { select: { products: true } } } },
      products: { orderBy: { createdAt: "desc" }, include: { category: { select: { id: true, name: true } } } },
      orders: {
        orderBy: { createdAt: "desc" },
        take: 100,
        include: { items: { include: { product: { select: { name: true } } } } },
      },
    },
  });

  return (
    <StoreDashboard
      initialStore={store ? JSON.parse(JSON.stringify(store)) : null}
      orgName={session.org.name}
      orgSlug={session.org.slug}
      canEdit={session.role === "OWNER" || session.role === "ADMIN"}
    />
  );
}
