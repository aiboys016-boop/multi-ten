import "server-only";
import { cookies } from "next/headers";
import { DEFAULT_LOCALE, isLocale, LOCALE_COOKIE } from "@/i18n/config";
import { loadMessages } from "@/i18n/messages";

/** What a shop visitor reads: their own choice, else the language the owner set for the shop */
export async function visitorLanguage(shopLanguage: string) {
  const chosen = (await cookies()).get(LOCALE_COOKIE)?.value;
  return isLocale(chosen) ? chosen : isLocale(shopLanguage) ? shopLanguage : DEFAULT_LOCALE;
}

/** For NextIntlClientProvider around the public pages: only the texts they use */
export async function shopTexts(shopLanguage: string) {
  const locale = await visitorLanguage(shopLanguage);
  const { shop } = await loadMessages(locale);
  return { locale, messages: { shop } };
}
