import { arabicStatus } from "#lib/arabic.ts";
import type { CategoryTree } from "#lib/schemas/entities/category.ts";
import type { RouterOutput } from "#lib/trpc.ts";

export type CategoryProduct =
  RouterOutput["admin"]["products"]["queries"]["getByCategory"][number];

export const categoriesKey = ["admin", "categories", "findAll"] as const;
export const categoryProductsKey = (categoryId: number) =>
  ["admin", "products", "getByCategory", { categoryId }] as const;
export const categoryAttributesKey = (categoryId: number) =>
  ["admin", "attributes", "getCategoryAttributes", { categoryId }] as const;

export function categoryArabicStatus(category: CategoryTree) {
  return arabicStatus(
    [category.name_ar, category.description_ar],
    category.ar_reviewed ?? false,
  );
}

export function findCategory(
  nodes: CategoryTree[],
  id: number,
): CategoryTree | undefined {
  for (const node of nodes) {
    if (node.id === id) return node;
    const inChild = node.children ? findCategory(node.children, id) : undefined;
    if (inChild) return inChild;
  }
  return undefined;
}

export function findParentCategory(
  nodes: CategoryTree[],
  id: number,
  parent?: CategoryTree,
): CategoryTree | undefined {
  for (const node of nodes) {
    if (node.id === id) return parent;
    const found = node.children
      ? findParentCategory(node.children, id, node)
      : undefined;
    if (found) return found;
  }
  return undefined;
}

export function countCategories(nodes: CategoryTree[]): number {
  return nodes.reduce(
    (count, node) => count + 1 + countCategories(node.children ?? []),
    0,
  );
}

/** The branches holding a category whose name matches, each cut down to those matches. */
export function filterCategories(
  nodes: CategoryTree[],
  query: string,
): CategoryTree[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return nodes;

  return nodes.flatMap((node) => {
    if (node.name.toLowerCase().includes(needle)) return [node];
    const children = filterCategories(node.children ?? [], needle);
    return children.length > 0 ? [{ ...node, children }] : [];
  });
}

export type CategoryRow = {
  key: string;
  depth: number;
  category: CategoryTree;
};

/** Every category in reading order with its depth, as the tree shows it unfolded. */
export function flattenCategories(
  nodes: CategoryTree[],
  depth = 0,
): CategoryRow[] {
  return nodes.flatMap((category) => [
    { key: String(category.id), depth, category },
    ...flattenCategories(category.children ?? [], depth + 1),
  ]);
}

/**
 * The tree with category `id` moved under `parentId` (null for the root), as
 * the server will return it: sub-categories sort by name, and a root keeps
 * the place it was dropped at until the list reloads.
 */
export function moveCategory(
  nodes: CategoryTree[],
  id: number,
  parentId: number | null,
  rootIndex: number,
): CategoryTree[] {
  const moved = findCategory(nodes, id);
  if (!moved) return nodes;

  const without = (list: CategoryTree[]): CategoryTree[] =>
    list
      .filter((node) => node.id !== id)
      .map((node) =>
        node.children ? { ...node, children: without(node.children) } : node,
      );
  const rest = without(nodes);

  if (parentId === null) {
    return rest.toSpliced(rootIndex, 0, moved);
  }

  const into = (list: CategoryTree[]): CategoryTree[] =>
    list.map((node) =>
      node.id === parentId
        ? {
            ...node,
            children: [...(node.children ?? []), moved].sort((a, b) =>
              a.name.localeCompare(b.name),
            ),
          }
        : node.children
          ? { ...node, children: into(node.children) }
          : node,
    );
  return into(rest);
}
