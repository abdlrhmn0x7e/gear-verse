import { m } from "#lib/paraglide/messages.js";
import { getLocale } from "#lib/paraglide/runtime.js";
import {
  hasStoreFilters,
  parseStoreFilters,
  toProductsPageInput,
} from "#lib/listing/filters.ts";
import {
  getRootCategories,
  getStoreFilters,
  getStorePage,
} from "#lib/listing/listing.server.ts";
import { pageMetadata } from "#lib/seo/metadata.ts";
import { collectionPageJsonLd } from "#lib/seo/structured-data.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ url }) => {
  const locale = getLocale();
  const filters = parseStoreFilters(url.searchParams);
  const input = toProductsPageInput(filters, locale);
  const unfilteredInput = toProductsPageInput(
    parseStoreFilters(new URLSearchParams()),
    locale,
  );
  // the JSON-LD lists the clean store, so a filtered or sorted copy describes the page it canonicalises to
  const [page, unfiltered, categories, filterOptions] = await Promise.all([
    getStorePage(input),
    getStorePage(unfilteredInput),
    getRootCategories(locale),
    getStoreFilters(),
  ]);
  const title = m.products_metadata_storeTitle();
  const description = m.products_metadata_storeDescription();

  return {
    input,
    page,
    hasFilters: hasStoreFilters(filters),
    filterOptions,
    chips: [
      {
        kind: "all" as const,
        name: m.products_chips_allProducts(),
        href: "/products",
        active: true,
      },
      ...categories.map((category) => ({
        kind: "category" as const,
        name: category.name,
        fallback: category.fallback?.name,
        href: `/categories/${category.slug}`,
        active: false,
      })),
    ],
    // filtered and sorted URLs get noindex from hooks.server.ts and canonicalise here, in each locale
    meta: pageMetadata({ title, description, path: "/products", origin: url.origin }),
    jsonLd:
      unfiltered.data.length > 0
        ? [
            collectionPageJsonLd({
              name: m.products_store_title(),
              description,
              path: "/products",
              products: unfiltered.data,
              locale,
              origin: url.origin,
            }),
          ]
        : [],
  };
};
