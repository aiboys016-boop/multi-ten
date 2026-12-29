import { redirect } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { pageTitle } from "@/i18n/page-title";
import { DEFAULT_LOCALE, isLocale } from "@/i18n/config";
import { loadScopedMessages } from "@/i18n/messages";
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

  const [rawLocale, t] = await Promise.all([getLocale(), getTranslations("onboarding")]);
  const locale = isLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE;
  const messages = await loadScopedMessages(locale, ["onboarding"]);
  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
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
    </NextIntlClientProvider>
  );
}
