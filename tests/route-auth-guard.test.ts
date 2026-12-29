import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = path.resolve(import.meta.dirname, "..");

function findPages(dir: string, out: string[] = []): string[] {
  const full = path.join(ROOT, dir);
  if (!fs.existsSync(full)) return out;
  for (const entry of fs.readdirSync(full, { withFileTypes: true })) {
    const rel = path.join(dir, entry.name);
    if (entry.isDirectory()) findPages(rel, out);
    else if (entry.name === "page.tsx") out.push(rel.replace(/\\/g, "/"));
  }
  return out.sort();
}

describe("Route-level auth guards (prevents parallel layout+page data leaks)", () => {
  it("guards every /admin/**/page.tsx with requireSuperAdmin()", () => {
    const pages = findPages("src/app/admin");
    expect(pages.length).toBeGreaterThanOrEqual(8);
    const unguarded = pages.filter((rel) => {
      const txt = fs.readFileSync(path.join(ROOT, rel), "utf8");
      return !/\bawait\s+requireSuperAdmin\s*\(/.test(txt);
    });
    expect(unguarded).toEqual([]);
  });

  it("guards every non-redirect /app/**/page.tsx with requireOrg() or requireUser()", () => {
    const pages = findPages("src/app/app").filter((rel) => rel !== "src/app/app/settings/page.tsx");
    expect(pages.length).toBeGreaterThanOrEqual(7);
    const unguarded = pages.filter((rel) => {
      const txt = fs.readFileSync(path.join(ROOT, rel), "utf8");
      // Allow either `await requireOrg(...)` or `Promise.all([requireOrg(...), ...])`
      return !/\b(?:await\s+|Promise\.all\([^)]*?)(requireOrg|requireUser)\s*\(/.test(txt);
    });
    expect(unguarded).toEqual([]);
  });

  it("keeps loading.tsx absent from routes that call notFound() for hard HTTP 404s", () => {
    const forbidden = [
      "src/app/loading.tsx",
      "src/app/admin/loading.tsx",
      "src/app/store/[slug]/loading.tsx",
      "src/app/store/[slug]/item/[id]/loading.tsx",
    ].filter((rel) => fs.existsSync(path.join(ROOT, rel)));
    expect(forbidden).toEqual([]);
  });
});
