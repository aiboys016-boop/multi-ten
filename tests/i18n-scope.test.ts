import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = path.resolve(import.meta.dirname, "..");

function walkCode(dir: string, out: string[] = []): string[] {
  const full = path.join(ROOT, dir);
  if (!fs.existsSync(full)) return out;
  for (const entry of fs.readdirSync(full, { withFileTypes: true })) {
    const rel = path.join(dir, entry.name);
    if (entry.isDirectory()) walkCode(rel, out);
    else if (/\.(ts|tsx)$/.test(entry.name)) out.push(rel);
  }
  return out;
}

function clientNamespaces(dirs: string[]): { ns: string; file: string }[] {
  const found: { ns: string; file: string }[] = [];
  for (const d of dirs) {
    for (const rel of walkCode(d)) {
      const txt = fs.readFileSync(path.join(ROOT, rel), "utf8");
      if (!/["']use client["']/.test(txt)) continue;
      for (const m of txt.matchAll(/\buseTranslations\(\s*["']([^"']*)["']\s*\)/g)) {
        found.push({ ns: m[1]!.split(".")[0]!, file: rel });
      }
      if (/\buseTranslations\(\s*\)/.test(txt)) {
        found.push({ ns: "<ROOT>", file: rel });
      }
    }
  }
  return found;
}

function readScopeList(file: string, pattern: RegExp): Set<string> {
  const txt = fs.readFileSync(path.join(ROOT, file), "utf8");
  const m = txt.match(pattern);
  if (!m) throw new Error(`Could not find scope list in ${file}`);
  return new Set([...m[1]!.matchAll(/["']([^"']+)["']/g)].map((x) => x[1]!));
}

describe("NextIntlClientProvider scoped namespaces", () => {
  it("keeps public pages free of client useTranslations() calls", () => {
    const used = clientNamespaces([
      "src/components/home",
      "src/app/bazaar",
      "src/app/city",
      "src/app/sell",
      "src/app/about",
      "src/app/contact",
      "src/app/privacy",
      "src/app/terms",
    ]);
    expect(used).toEqual([]);
  });

  it("covers all client namespaces in (auth) layout", () => {
    const scope = readScopeList("src/app/(auth)/layout.tsx", /loadScopedMessages\([^,]+,\s*\[([^\]]+)\]/);
    const missing = clientNamespaces(["src/app/(auth)"]).filter((u) => !scope.has(u.ns));
    expect(missing).toEqual([]);
  });

  it("covers all client namespaces in onboarding page", () => {
    const scope = readScopeList("src/app/onboarding/page.tsx", /loadScopedMessages\([^,]+,\s*\[([^\]]+)\]/);
    const missing = clientNamespaces(["src/app/onboarding"]).filter((u) => !scope.has(u.ns));
    expect(missing).toEqual([]);
  });

  it("covers all client namespaces in admin layout (including ConsoleShell & ShellNotice)", () => {
    const scope = readScopeList("src/app/admin/layout.tsx", /ADMIN_NAMESPACES\s*=\s*\[([^\]]+)\]/);
    const used = clientNamespaces(["src/app/admin"]).concat(
      clientNamespaces(["src/components/app-shell"]).filter((u) => !u.file.endsWith("app-shell.tsx")),
    );
    const missing = used.filter((u) => !scope.has(u.ns));
    expect(missing).toEqual([]);
  });

  it("covers all client namespaces in seller /app layout (including AppShell & store widgets)", () => {
    const scope = readScopeList("src/app/app/layout.tsx", /APP_NAMESPACES\s*=\s*\[([^\]]+)\]/);
    const used = clientNamespaces(["src/app/app", "src/components/app-shell", "src/components/store"]);
    const missing = used.filter((u) => !scope.has(u.ns));
    expect(missing).toEqual([]);
  });

  it("keeps storefront client namespaces scoped to shop only", () => {
    const used = clientNamespaces(["src/app/store"]).filter((u) => u.ns !== "shop");
    expect(used).toEqual([]);
  });
});
