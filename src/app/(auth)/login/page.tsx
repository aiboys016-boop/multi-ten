import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { GoogleAuthButton } from "@/components/auth/google-button";
import { pageTitle } from "@/i18n/page-title";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { isGoogleOAuthConfigured } from "@/lib/auth/google";
import { DEMO_ACCOUNTS, DEMO_PASSWORD, isDemo } from "@/lib/demo/mode";
import { LoginForm } from "./login-form";

export const dynamic = "force-dynamic";
export const generateMetadata = pageTitle("auth.signIn");

export default async function LoginPage() {
  const t = await getTranslations("auth");
  const googleEnabled = isGoogleOAuthConfigured();
  const demo = isDemo() ? DEMO_ACCOUNTS.map((a) => ({ key: a.key, email: a.email, password: DEMO_PASSWORD, next: a.key === "admin" ? "/admin" : "/app" })) : undefined;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl"><h1 className="m-0 text-xl font-semibold tracking-tight">{t("signInTitle")}</h1></CardTitle>
        <CardDescription>{t("signInSubtitle")}</CardDescription>
      </CardHeader>
      <CardContent>
        <Suspense>
          {googleEnabled && <GoogleAuthButton />}
          <LoginForm demo={demo} />
        </Suspense>
      </CardContent>
      {!demo && (
        <CardFooter className="justify-center text-sm text-muted-foreground">
          {t("noAccount")}&nbsp;
          <Link prefetch={false} href="/register" className="font-medium text-foreground hover:underline">
            {t("createAccount")}
          </Link>
        </CardFooter>
      )}
    </Card>
  );
}
