import { pageTitle } from "@/i18n/page-title";
import { requireOrg, roleAtLeast } from "@/lib/auth/session";
import { SUGGESTED_MODELS } from "@/lib/ai/providers";
import { AiSettings } from "./ai-settings";

export const generateMetadata = pageTitle("aiSettings.title");

export default async function AiSettingsPage() {
  const session = await requireOrg();
  return <AiSettings canManage={roleAtLeast(session.role, "ADMIN")} suggestedModels={SUGGESTED_MODELS} />;
}
