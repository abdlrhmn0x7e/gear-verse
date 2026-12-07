import { invalidateCache } from "../cache";

// tRPC mutations, auth hooks and checkout call these once their write is done; the next read waits for fresh data
export { invalidateCache };

/**
 * Invalidates everything that shows the category tree: the menus and chips,
 * each category's sub-categories and filters, the home page covers, the
 * category and product breadcrumbs, and the sitemap. They all read the whole
 * tree, so moving a category refreshes its old and new parents alike.
 */
export async function invalidateCategories() {
  await Promise.all([
    invalidateCache("categories-menu"),
    invalidateCache("category-filters"),
    invalidateCache("sitemap"),
  ]);
}

/**
 * Invalidates the category filter sidebars, the only cached view of the
 * attributes and their values. Filtering products by an attribute runs live.
 */
export async function invalidateAttributes() {
  await invalidateCache("category-filters");
}

/**
 * Invalidates the product pages and the cached product listings, which only
 * show products that are in stock. Call it after the write is done.
 *
 * "sitemap" covers which products and categories are live: publishing,
 * archiving and stock changes all move a page in or out of it.
 */
export async function invalidateProducts(productIds: number[]) {
  await Promise.all([
    ...Array.from(new Set(productIds), (id) =>
      invalidateCache(`products:${id}`),
    ),
    invalidateCache("recent-products"),
    invalidateCache("products-menu"),
    invalidateCache("sitemap"),
  ]);
}
