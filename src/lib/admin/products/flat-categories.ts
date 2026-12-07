import type {
  CategoryIconEnum,
  CategoryTree,
} from "#lib/schemas/entities/category.ts";

export type FlatCategory = Omit<CategoryTree, "children"> & {
  /** Root to this category, itself included. */
  path: { icon: CategoryIconEnum; name: string }[];
};

/** The category tree as one list, parents before their children, each with its path from the root. */
export function flatCategories(
  categories: CategoryTree[],
  parentPath: FlatCategory["path"] = [],
): FlatCategory[] {
  return categories.flatMap(({ children, ...category }) => {
    const path = [...parentPath, { icon: category.icon, name: category.name }];
    return [{ ...category, path }, ...flatCategories(children ?? [], path)];
  });
}
