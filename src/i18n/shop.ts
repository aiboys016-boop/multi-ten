import { createTranslator } from "next-intl";
import { DEFAULT_LOCALE, isLocale } from "./config";
import { loadMessages } from "./messages";

/** The public shop's texts outside a component: link previews, checkout errors, the order message */
export async function shopTranslator(language: unknown) {
  const locale = isLocale(language) ? language : DEFAULT_LOCALE;
  const { shop } = await loadMessages(locale);
  return createTranslator({ locale, messages: { shop }, namespace: "shop" });
}

export type ShopTranslator = Awaited<ReturnType<typeof shopTranslator>>;
