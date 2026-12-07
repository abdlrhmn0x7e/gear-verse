/**
 * The listing pages' URL params, read the same way by the load and by the filter controls. Names and formats are
 * legacy's nuqs parsers, so indexed and shared links keep working. This file imports nothing from SvelteKit.
 */
import type { Locale } from "#lib/i18n/routing.ts";
import {
  arrayOf,
  boolean,
  integer,
  oneOf,
  parseQuery,
  string,
  type Schema,
} from "#lib/query-params.ts";
import type { CategoryProductsInput } from "#lib/schemas/contracts/public/categories.ts";
import type { ProductsGetPageInput } from "#lib/schemas/contracts/public/products.ts";

export const STORE_PAGE_SIZE = 24;
export const CATEGORY_PAGE_SIZE = 24;

export const SORT_VALUES = [
  "newest",
  "oldest",
  "price-asc",
  "price-desc",
] as const;
export type SortValue = (typeof SORT_VALUES)[number];

// nuqs read `brands=` as no brands, not as one empty slug
const slug = { ...string, parse: (raw: string) => raw || null };

/** Brand and price, which both listings filter by. */
const sharedQuery = {
  brands: arrayOf(slug),
  minPrice: integer,
  maxPrice: integer,
};

export const storeQuery = {
  title: string,
  categories: arrayOf(slug),
  ...sharedQuery,
  sortBy: oneOf(SORT_VALUES),
};

export type StoreFilters = ReturnType<typeof parseStoreFilters>;

export function parseStoreFilters(searchParams: { get: (name: string) => string | null }) {
  return parseQuery(storeQuery, searchParams);
}

/** Any param that narrows the store, the search included; the sort only reorders it. */
export function hasStoreFilters(filters: StoreFilters) {
  return Object.entries(filters).some(
    ([key, value]) => key !== "sortBy" && value !== null,
  );
}

export function toProductsPageInput(
  filters: StoreFilters,
  locale: Locale,
): ProductsGetPageInput {
  const hasPrice = filters.minPrice !== null || filters.maxPrice !== null;

  return {
    pageSize: STORE_PAGE_SIZE,
    filters: {
      title: filters.title ?? undefined,
      brands: filters.brands ?? undefined,
      categories: filters.categories ?? undefined,
      price: hasPrice
        ? { min: filters.minPrice ?? 0, max: filters.maxPrice ?? 99999 }
        : undefined,
    },
    sortBy: filters.sortBy ?? "trending",
    locale,
  };
}

export type AttributeType = "MULTISELECT" | "SELECT" | "BOOLEAN";

const ATTRIBUTE_PARAMS = {
  MULTISELECT: { prefix: "multi.", parser: arrayOf(slug) },
  SELECT: { prefix: "select.", parser: slug },
  BOOLEAN: { prefix: "bool.", parser: boolean },
} as const;

/**
 * `multi.color`, `select.color` or `bool.wireless`: an attribute's param, typed by how it filters. An attribute without
 * a type shows as chips, as in legacy.
 */
export function attributeParam(
  type: AttributeType | null,
  attributeSlug: string | null,
) {
  return `${ATTRIBUTE_PARAMS[type ?? "MULTISELECT"].prefix}${attributeSlug ?? "unknown-key"}`;
}

function attributeType(key: string): AttributeType | null {
  for (const [type, { prefix }] of Object.entries(ATTRIBUTE_PARAMS)) {
    if (key.startsWith(prefix)) return type as AttributeType;
  }
  return null;
}

/**
 * The category page's params: brand, price and every attribute param, those the panel offers and any other in the
 * URL, as legacy's parsers read them. The category page has no sort.
 */
export function categoryQuery(
  attributes: { type: AttributeType | null; slug: string | null }[],
  searchParams: { keys: () => Iterable<string> },
): Schema {
  const keys = [
    ...attributes.map((attribute) =>
      attributeParam(attribute.type, attribute.slug),
    ),
    ...searchParams.keys(),
  ];
  const schema: Schema = { ...sharedQuery };
  for (const key of keys) {
    const type = attributeType(key);
    if (type) schema[key] = ATTRIBUTE_PARAMS[type].parser;
  }
  return schema;
}

type CategoryFilters = NonNullable<CategoryProductsInput["filters"]>;

export function toCategoryProductsInput(
  slug: string,
  searchParams: URLSearchParams,
  locale: Locale,
): CategoryProductsInput {
  const values = parseQuery(categoryQuery([], searchParams), searchParams);
  const attributes: CategoryFilters["attributes"] = [];
  for (const [key, value] of Object.entries(values)) {
    if (value !== null && attributeType(key)) {
      attributes.push({ type: key, value } as CategoryFilters["attributes"][number]);
    }
  }

  return {
    pageSize: CATEGORY_PAGE_SIZE,
    slug,
    filters: {
      brands: values.brands ?? undefined,
      attributes,
      // as legacy: a minimum alone doesn't filter the category page
      price: values.maxPrice
        ? { min: values.minPrice ?? 0, max: values.maxPrice }
        : undefined,
    },
    locale,
  };
}

export function hasCategoryFilters(input: CategoryProductsInput) {
  const filters = input.filters!;
  return (
    Boolean(filters.brands?.length) ||
    filters.attributes.length > 0 ||
    Boolean(filters.price)
  );
}
