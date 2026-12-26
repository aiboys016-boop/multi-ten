"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Field, FormMessage } from "@/components/forms";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/client/api-client";
import { DRAFT_SHOP_KEY } from "@/lib/store/theme";

export function CreateOrgForm() {
  const t = useTranslations("onboarding");
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const form = useRef<HTMLFormElement>(null);

  // The name painted on the landing page before signing up
  useEffect(() => {
    try {
      const name = JSON.parse(localStorage.getItem(DRAFT_SHOP_KEY) ?? "null")?.name;
      const input = form.current?.elements.namedItem("orgName");
      if (typeof name === "string" && input instanceof HTMLInputElement && !input.value) input.value = name;
    } catch {
      // Nothing painted, or storage is blocked
    }
  }, []);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setError(null);
    const res = await apiFetch("/api/orgs", { body: { name: new FormData(e.currentTarget).get("orgName") } });
    if (!res.ok) {
      setError(res.error);
      setPending(false);
      return;
    }
    router.replace("/app/store?setup=1");
    router.refresh();
  }

  return (
    <form ref={form} onSubmit={onSubmit} className="grid gap-4">
      <FormMessage type="error">{error}</FormMessage>
      <Field id="orgName" label={t("orgName")} placeholder={t("orgNamePlaceholder")} required minLength={2} maxLength={80} autoFocus />
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? t("creating") : t("create")}
      </Button>
    </form>
  );
}
