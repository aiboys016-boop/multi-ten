import type { AbstractIntlMessages } from "next-intl";
import en from "../../messages/en.json";
import { DEFAULT_LOCALE, type Locale } from "./config";

function fill(base: AbstractIntlMessages, over: AbstractIntlMessages): AbstractIntlMessages {
  const out: AbstractIntlMessages = { ...base };
  for (const [key, value] of Object.entries(over)) {
    const below = out[key];
    out[key] = typeof value === "object" && typeof below === "object" ? fill(below, value) : value;
  }
  return out;
}

/** All texts of a language, with English for what isn't translated yet */
export async function loadMessages(locale: Locale): Promise<typeof en> {
  if (locale === DEFAULT_LOCALE) return en;
  return fill(en, (await import(`../../messages/${locale}.json`)).default) as typeof en;
}
