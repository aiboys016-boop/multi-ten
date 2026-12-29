import { NextIntlClientProvider } from "next-intl";
import { getLocale } from "next-intl/server";
import { LanguageSwitch } from "@/components/language-switch";
import { ShopDoor } from "@/components/shop-door";
import { DEFAULT_LOCALE, isLocale } from "@/i18n/config";
import { loadScopedMessages } from "@/i18n/messages";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const rawLocale = await getLocale();
  const locale = isLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE;
  const messages = await loadScopedMessages(locale, ["auth", "invite"]);
  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      <ShopDoor>
        {children}
        <div className="pb-3 text-center"><LanguageSwitch /></div>
      </ShopDoor>
    </NextIntlClientProvider>
  );
}
