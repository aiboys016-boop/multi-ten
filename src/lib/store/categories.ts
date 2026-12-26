/**
 * Pure hierarchy helpers for up to 3-level store categories
 * (e.g. Clothes › Winter Wear › Hoodie). Cycle-safe and zero DB imports.
 */
export interface CategoryNode {
  id: string;
  name: string;
  parentId: string | null;
}

export const MAX_CATEGORY_DEPTH = 2; // 0 = top, 1 = sub, 2 = sub-sub (3 levels total)

export function categoryDepth(id: string, byId: Map<string, CategoryNode>): number {
  let depth = 0;
  let curr = byId.get(id)?.parentId ?? null;
  const seen = new Set<string>([id]);
  while (curr && !seen.has(curr) && depth <= MAX_CATEGORY_DEPTH + 2) {
    seen.add(curr);
    const parent = byId.get(curr);
    if (!parent) break;
    depth += 1;
    curr = parent.parentId;
  }
  return depth;
}

export function categoryPathLabel(id: string, byId: Map<string, CategoryNode>): string {
  const parts: string[] = [];
  let curr: string | null = id;
  const seen = new Set<string>();
  while (curr && !seen.has(curr) && parts.length <= MAX_CATEGORY_DEPTH + 2) {
    seen.add(curr);
    const node = byId.get(curr);
    if (!node) break;
    parts.push(node.name);
    curr = node.parentId;
  }
  return parts.reverse().join(" › ");
}

/** Returns `rootId` plus all descendants (children & grandchildren). Cycle-safe. */
export function descendantCategoryIds(rootId: string, categories: CategoryNode[]): Set<string> {
  const childrenByParent = new Map<string, string[]>();
  for (const c of categories) {
    if (!c.parentId) continue;
    const list = childrenByParent.get(c.parentId);
    if (list) list.push(c.id);
    else childrenByParent.set(c.parentId, [c.id]);
  }
  const result = new Set<string>([rootId]);
  const stack = [rootId];
  while (stack.length > 0) {
    const curr = stack.pop()!;
    for (const childId of childrenByParent.get(curr) ?? []) {
      if (!result.has(childId)) {
        result.add(childId);
        stack.push(childId);
      }
    }
  }
  return result;
}

/** Sorts categories in deterministic tree order with `depth` and full breadcrumb `pathLabel`. */
export function sortCategoriesByTree<T extends CategoryNode>(
  categories: T[],
): (T & { depth: number; pathLabel: string })[] {
  const byId = new Map<string, CategoryNode>(categories.map((c) => [c.id, c]));
  const childrenByParent = new Map<string, T[]>();
  const roots: T[] = [];

  for (const c of categories) {
    if (c.parentId && byId.has(c.parentId)) {
      const list = childrenByParent.get(c.parentId);
      if (list) list.push(c);
      else childrenByParent.set(c.parentId, [c]);
    } else {
      roots.push(c);
    }
  }

  const sortByName = (a: T, b: T) => a.name.localeCompare(b.name);
  roots.sort(sortByName);
  for (const list of childrenByParent.values()) list.sort(sortByName);

  const ordered: (T & { depth: number; pathLabel: string })[] = [];
  const visited = new Set<string>();
  const walk = (node: T, depth: number) => {
    if (visited.has(node.id)) return;
    visited.add(node.id);
    ordered.push({ ...node, depth, pathLabel: categoryPathLabel(node.id, byId) });
    for (const child of childrenByParent.get(node.id) ?? []) {
      walk(child, depth + 1);
    }
  };
  for (const root of roots) walk(root, 0);
  // Fallback for any malformed cycle nodes
  for (const c of categories) {
    if (!visited.has(c.id)) walk(c, 0);
  }
  return ordered;
}

/** Validates whether a new category can be attached under `parentId` (max 3 total levels). */
export function canAttachToParent(
  parentId: string | null | undefined,
  byId: Map<string, CategoryNode>,
): { ok: true } | { ok: false; reason: "not_found" | "max_depth" } {
  if (!parentId) return { ok: true };
  if (!byId.has(parentId)) return { ok: false, reason: "not_found" };
  if (categoryDepth(parentId, byId) >= MAX_CATEGORY_DEPTH) {
    return { ok: false, reason: "max_depth" };
  }
  return { ok: true };
}
