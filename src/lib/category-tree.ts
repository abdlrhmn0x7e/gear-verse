import { getLocale } from "#lib/paraglide/runtime.js";
import type { CategoryTree } from "#lib/schemas/entities/category.ts";
import { app } from "#server/application/index.ts";
import { cached } from "#server/cache.ts";

export function getCategoryTree() {
  // the admin has no /ar URLs, so it reads English
  const locale = getLocale();
  return cached(`category-tree:${locale}`, ["categories-menu"], () =>
    app.public.categories.queries.findAll(undefined, locale),
  );
}

/** Root-to-node path of the first category matching `match`, or an empty array. */
export function findCategoryPath(
  nodes: CategoryTree[],
  match: (node: CategoryTree) => boolean,
): CategoryTree[] {
  for (const node of nodes) {
    if (match(node)) return [node];
    const rest = findCategoryPath(node.children ?? [], match);
    if (rest.length > 0) return [node, ...rest];
  }
  return [];
}
