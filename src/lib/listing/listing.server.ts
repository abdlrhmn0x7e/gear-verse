import type { Locale } from "#lib/i18n/routing.ts";
import type { CategoryProductsInput } from "#lib/schemas/contracts/public/categories.ts";
import type { ProductsGetPageInput } from "#lib/schemas/contracts/public/products.ts";
import { app } from "#server/application/index.ts";
import { cached } from "#server/cache.ts";

// the input holds every filter, the sort, the page size and the locale, so it is the key

export function getStorePage(input: ProductsGetPageInput) {
  return cached(
    `store-products:${JSON.stringify(input)}`,
    ["recent-products", "sitemap", "reviews"],
    () => app.public.products.queries.getPage(input),
  );
}

export function getCategoryPage(input: CategoryProductsInput) {
  return cached(
    `category-products:${JSON.stringify(input)}`,
    ["recent-products", "sitemap", "categories-menu", "reviews"],
    () => app.public.categories.queries.getProductsPage(input),
  );
}

/** The store's brand and price filters; both count only live products, which product edits change. */
export function getStoreFilters() {
  return cached("store-filters", ["filters", "recent-products"], async () => {
    const [brands, priceRange] = await Promise.all([
      app.public.brands.queries.findAll(),
      app.public.products.queries.getPriceRange(),
    ]);
    return { brands, priceRange, attributes: [] };
  });
}

export function getCategoryFilters(slug: string) {
  return cached(
    `category-filters:${slug}`,
    ["category-filters", slug, "recent-products"],
    async () => {
      const [attributes, brands, priceRange] = await Promise.all([
        app.public.categories.queries.getAttributes(slug),
        app.public.brands.queries.findAll({
          filters: { categorySlug: slug },
        }),
        app.public.products.queries.getPriceRange({ categorySlug: slug }),
      ]);
      return { brands, priceRange, attributes };
    },
  );
}

export type ListingFilters = Awaited<ReturnType<typeof getCategoryFilters>>;

/** The root categories with stock, for the chips row. */
export function getRootCategories(locale: Locale) {
  return cached(
    `category-chips:${locale}`,
    ["categories-menu", "sitemap"],
    () => app.public.categories.queries.findRoots(locale),
  );
}

/** A category's sub-categories with stock. */
export function getSubCategories(slug: string, locale: Locale) {
  return cached(
    `category-children:${slug}:${locale}`,
    ["categories-menu", "sitemap"],
    () => app.public.categories.queries.getChildren(slug, locale),
  );
}
