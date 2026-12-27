import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { pageTitle } from "@/i18n/page-title";
import { ShopDoor } from "@/components/shop-door";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireUser } from "@/lib/auth/session";
import { CreateOrgForm } from "./create-org-form";

export const generateMetadata = pageTitle("onboarding.title");

export default async function OnboardingPage({ searchParams }: PageProps<"/onboarding">) {
  const session = await requireUser();
  const { new: wantsNew } = await searchParams;
  // Users who already belong to an organization only come here to add another one
  if (session.org && !wantsNew) redirect("/app");

  const t = await getTranslations("onboarding");
  return (
    <ShopDoor>
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">{t("title")}</CardTitle>
          <CardDescription>{t("subtitle")}</CardDescription>
        </CardHeader>
        <CardContent>
          <CreateOrgForm />
        </CardContent>
      </Card>
    </ShopDoor>
  );
}
