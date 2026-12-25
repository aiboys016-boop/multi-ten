import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

/** `export const generateMetadata = pageTitle("nav.inbox")`: the browser tab in the user's language */
export const pageTitle = (key: string) => async (): Promise<Metadata> => ({ title: (await getTranslations())(key as "nav.inbox") });
