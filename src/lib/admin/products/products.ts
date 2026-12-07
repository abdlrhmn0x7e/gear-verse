import type { productsQuery } from "#lib/admin/list-queries.ts";
import type { QueryValues } from "#lib/query-params.ts";
import type { ProductsFilter } from "#lib/schemas/contracts/admin/products.ts";
import type { RouterOutput } from "#lib/trpc.ts";

export type ProductRow =
  RouterOutput["admin"]["products"]["queries"]["getPage"]["data"][number];
export type ProductsPage = RouterOutput["admin"]["products"]["queries"]["getPage"];

export const PRODUCTS_PAGE_SIZE = 15;

/** The list's filters from its URL; the load and the table build the same query keys from it. */
export function productsFilters({
  title,
  brands,
  categories,
  arabic,
}: Pick<
  QueryValues<typeof productsQuery>,
  "title" | "brands" | "categories" | "arabic"
>): NonNullable<ProductsFilter> {
  return {
    title: title ?? undefined,
    brands: brands ?? undefined,
    categories: categories ?? undefined,
    arabic: arabic ?? undefined,
  };
}

/** Every pinned-products query, whatever the filters. */
export const pinnedRoot = ["admin", "products", "getPinned"] as const;
/** Every page of the products list, whatever the filters. */
export const pagesRoot = ["admin", "products", "getPage", "infinite"] as const;

export const pinnedKey = (filters: ProductsFilter) =>
  [...pinnedRoot, { filters }] as const;
export const pagesKey = (filters: ProductsFilter) =>
  [...pagesRoot, { pageSize: PRODUCTS_PAGE_SIZE, filters }] as const;
