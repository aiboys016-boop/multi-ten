import { pageTitle } from "@/i18n/page-title";
import { requireOrg } from "@/lib/auth/session";
import { storeForDashboard } from "@/lib/store/dashboard";
import { StoreDashboard } from "./store-dashboard";

export const generateMetadata = pageTitle("nav.store");
export const dynamic = "force-dynamic";

export default async function StorePage({ searchParams }: PageProps<"/app/store">) {
  const [session, { setup }] = await Promise.all([requireOrg("AGENT"), searchParams]);
  const store = await storeForDashboard(session.org.id, session.org.timezone);

  return (
    <StoreDashboard
      key={session.org.id}
      initialStore={store ? JSON.parse(JSON.stringify(store)) : null}
      orgName={session.org.name}
      orgSlug={session.org.slug}
      canEdit={session.role === "OWNER" || session.role === "ADMIN"}
      openSetup={setup === "1"}
    />
  );
}
