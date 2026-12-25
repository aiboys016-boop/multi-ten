import { IntlMessageFormat } from "intl-messageformat";
import { describe, expect, it } from "vitest";
import { translateError } from "@/i18n/api-errors";
import { DEFAULT_LOCALE, LOCALES } from "@/i18n/config";
import en from "../messages/en.json";

type Tree = { [key: string]: string | Tree };
const flat = (tree: Tree, path = ""): [string, string][] => Object.entries(tree).flatMap(([k, v]) => (typeof v === "string" ? [[path + k, v] as [string, string]] : flat(v, `${path}${k}.`)));
/** The variables and tags of a text; a translation has to use the same ones */
const parts = (text: string, locale: string) => {
  const names = new Set<string>();
  const walk = (node: unknown) => {
    if (Array.isArray(node)) return node.forEach(walk);
    if (!node || typeof node !== "object") return;
    const n = node as { type?: number; value?: unknown };
    // 0 is plain text and 7 the "#" of a plural
    if (typeof n.type === "number" && n.type !== 0 && n.type !== 7) names.add(String(n.value));
    Object.values(node).forEach(walk);
  };
  walk(new IntlMessageFormat(text, locale).getAst());
  return [...names].sort();
};

const english = new Map(flat(en as Tree));

describe.each(LOCALES.filter((l) => l !== DEFAULT_LOCALE))("translation %s", (locale) => {
  it("only has texts the app knows, with the same variables", async () => {
    const texts = flat((await import(`../messages/${locale}.json`)).default as Tree);
    expect(texts.length).toBeGreaterThan(0);
    for (const [key, text] of texts) {
      expect(english.has(key), `${key} isn't in en.json`).toBe(true);
      expect(parts(text, locale), key).toEqual(parts(english.get(key)!, "en"));
    }
  });

  it("covers everything outside the platform admin, developer and install pages", async () => {
    const done = new Set(flat((await import(`../messages/${locale}.json`)).default as Tree).map(([k]) => k));
    expect([...english.keys()].filter((k) => !/^(admin\w*|developers|install)\./.test(k) && !done.has(k))).toEqual([]);
  });
});

it("translates API errors, and leaves unknown ones in English", async () => {
  expect(await translateError("Please sign in.", "hi")).toBe("पहले साइन इन करें।");
  expect(await translateError("Please sign in.", "en")).toBe("Please sign in.");
  expect(await translateError("constructor", "hi")).toBe("constructor");
});
