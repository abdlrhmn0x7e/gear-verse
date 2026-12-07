import { productsQuery } from "#lib/admin/list-queries.ts";
import {
  PRODUCTS_PAGE_SIZE,
  productsFilters,
} from "#lib/admin/products/products.ts";
import { findCategoryPath, getCategoryTree } from "#lib/category-tree.ts";
import { isAppError } from "#lib/errors/app-error.ts";
import { renderDescription } from "#lib/products/product-page.server.ts";
import { parseQuery } from "#lib/query-params.ts";
import { getStoreSettings } from "#lib/store-settings.ts";
import { app } from "#server/application/index.ts";
import type { PageServerLoad } from "./$types";

/** The product the drawer shows, as the legacy summary loaded it; null when it no longer exists. */
async function loadSummary(slug: string) {
  const product = await app.admin.products.queries
    .findSummaryBySlug(slug)
    .catch((error: unknown) => {
      if (isAppError(error) && error.kind === "NOT_FOUND") return null;
      throw error;
    });
  if (!product) return { slug, product: null };

  const [stats, reviews, categoryTree, { lowStockThreshold }] =
    await Promise.all([
      app.admin.products.queries.getSalesStats(product.id),
      app.public.reviews.queries.findAll(product.id),
      getCategoryTree(),
      getStoreSettings(),
    ]);
  return {
    slug,
    product,
    stats,
    reviews,
    lowStockThreshold,
    categoryPath: findCategoryPath(
      categoryTree,
      (node) => node.id === product.categoryId,
    ).map((node) => node.name),
    descriptionHtml: renderDescription(product.description),
  };
}

export const load: PageServerLoad = async ({ url, isDataRequest }) => {
  const params = parseQuery(productsQuery, url.searchParams);
  const filters = productsFilters(params);
  // a client navigation keeps the list it has (opening the drawer reloads this), and a first visit from another page
  // loads it in the browser
  const [list, summary] = await Promise.all([
    isDataRequest
      ? null
      : Promise.all([
          app.admin.products.queries.getPinned(filters),
          app.admin.products.queries.getPage({
            pageSize: PRODUCTS_PAGE_SIZE,
            filters,
          }),
        ]),
    params.slug ? loadSummary(params.slug) : null,
  ]);

  return { filters, pinned: list?.[0], firstPage: list?.[1], summary };
};
