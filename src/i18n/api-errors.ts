import { DEFAULT_LOCALE, isLocale } from "./config";

/**
 * API routes write their errors in English; this swaps in the reader's language on the way out.
 * messages/errors/<code>.json maps the English sentence to its translation, and an error that
 * isn't in it (most admin and developer ones) stays in English.
 */
export async function translateError(message: string, locale: unknown): Promise<string> {
  if (!isLocale(locale) || locale === DEFAULT_LOCALE) return message;
  const errors: Record<string, string> = await import(`../../messages/errors/${locale}.json`).then((m) => m.default, () => ({}));
  return Object.hasOwn(errors, message) ? errors[message]! : message;
}
