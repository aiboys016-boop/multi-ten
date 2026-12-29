import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { GoogleAuthButton } from "@/components/auth/google-button";
import { pageTitle } from "@/i18n/page-title";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { isGoogleOAuthConfigured } from "@/lib/auth/google";
import { isDemo } from "@/lib/demo/mode";
import { RegisterForm } from "./register-form";

export const dynamic = "force-dynamic";
export const generateMetadata = pageTitle("auth.createAccount");

export default async function RegisterPage() {
  // The live demo has ready-made accounts instead
  if (isDemo()) redirect("/login");
  const t = await getTranslations("auth");
  const googleEnabled = isGoogleOAuthConfigured();
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">{t("registerTitle")}</CardTitle>
        <CardDescription>{t("registerSubtitle")}</CardDescription>
      </CardHeader>
      <CardContent>
        <Suspense>{googleEnabled && <GoogleAuthButton />}</Suspense>
        <RegisterForm />
      </CardContent>
      <CardFooter className="justify-center text-sm text-muted-foreground">
        {t("haveAccount")}&nbsp;
        <Link prefetch={false} href="/login" className="font-medium text-foreground hover:underline">
          {t("signIn")}
        </Link>
      </CardFooter>
    </Card>
  );
}
