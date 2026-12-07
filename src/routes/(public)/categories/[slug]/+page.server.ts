import { error } from "@sveltejs/kit";
import type { Chip } from "#lib/components/listing/chip-nav.svelte";
import { findCategoryPath, getCategoryTree } from "#lib/category-tree.ts";
import {
  categorySeoSection,
  categorySeoTitles,
} from "#lib/listing/category-seo.server.ts";
import {
  hasCategoryFilters,
  toCategoryProductsInput,
} from "#lib/listing/filters.ts";
import {
  getCategoryFilters,
  getCategoryPage,
  getRootCategories,
  getSubCategories,
} from "#lib/listing/listing.server.ts";
import { m } from "#lib/paraglide/messages.js";
import { getLocale } from "#lib/paraglide/runtime.js";
import { getCategorySeoConfig } from "#lib/seo/category-content.ts";
import { pageMetadata } from "#lib/seo/metadata.ts";
import { findSitemapEntries } from "#lib/seo/sitemap-entries.ts";
import {
  breadcrumbJsonLd,
  categoryTrail,
  collectionPageJsonLd,
} from "#lib/seo/structured-data.ts";
import type { PageServerLoad } from "./$types";

/** Google cuts snippets at about 160 characters, so end on a whole word. */
function clampDescription(text: string) {
  if (text.length <= 160) return text;
  const space = text.lastIndexOf(" ", 157);
  return `${text.slice(0, space > 0 ? space : 157).trimEnd()}…`;
}

export const load: PageServerLoad = async ({ params, url }) => {
  const { slug } = params;
  const locale = getLocale();
  // decided before anything renders, so an unknown category is a real 404
  const path = findCategoryPath(
    await getCategoryTree(),
    (node) => node.slug === slug,
  );
  const category = path.at(-1);
  if (!category) error(404);

  const input = toCategoryProductsInput(slug, url.searchParams, locale);
  const [page, unfiltered, roots, children, filterOptions, indexable] =
    await Promise.all([
      getCategoryPage(input),
      // the JSON-LD lists the clean category, so a filtered copy describes the page it canonicalises to
      getCategoryPage(
        toCategoryProductsInput(slug, new URLSearchParams(), locale),
      ),
      getRootCategories(locale),
      Promise.all(path.map((node) => getSubCategories(node.slug, locale))),
      getCategoryFilters(slug),
      findSitemapEntries(),
    ]);

  const seoConfig = getCategorySeoConfig(slug);
  const seoTitles = seoConfig ? categorySeoTitles(seoConfig) : null;
  const heading = seoTitles?.heading ?? category.name;
  // an Arabic page without an Arabic description uses the Arabic template, not the English text
  const ownDescription =
    category.description && !category.fallback?.description
      ? category.description
      : null;
  const templateDescription = m.products_metadata_categoryDescription({
    name: category.name,
  });
  const categoryPath = `/categories/${slug}`;
  const isEmpty = !indexable.categories.some((live) => live.slug === slug);

  const toChip = (
    node: { name: string; slug: string; fallback?: { name: boolean } },
    active: boolean,
  ): Chip => ({
    kind: "category",
    name: node.name,
    fallback: node.fallback?.name,
    href: `/categories/${node.slug}`,
    active,
  });

  return {
    slug,
    input,
    page,
    hasFilters: hasCategoryFilters(input),
    filterOptions,
    category: {
      name: category.name,
      description: category.description ?? null,
      fallback: category.fallback,
    },
    /** a curated category's heading, which replaces its name */
    seoHeading: seoTitles?.heading ?? null,
    seo: seoConfig ? categorySeoSection(seoConfig) : null,
    chips: [
      {
        kind: "all",
        name: m.products_chips_allProducts(),
        href: "/products",
        active: false,
      },
      ...roots.map((root) => toChip(root, root.slug === path[0]!.slug)),
    ] satisfies Chip[],
    // one row per level; a level without live sub-categories has none
    subChipRows: path.flatMap((node, index) =>
      children[index]!.length === 0
        ? []
        : [
            {
              label: m.products_chips_subLabel({ name: node.name }),
              chips: [
                {
                  kind: "allIn",
                  name: node.name,
                  href: `/categories/${node.slug}`,
                  active: path[index + 1] === undefined,
                },
                ...children[index]!.map((child) =>
                  toChip(child, child.slug === path[index + 1]?.slug),
                ),
              ] satisfies Chip[],
            },
          ],
    ),
    // filtered URLs get noindex from hooks.server.ts and canonicalise here, in each locale
    meta: pageMetadata({
      title:
        seoTitles?.metaTitle ??
        m.products_metadata_categoryTitle({ name: category.name }),
      description: ownDescription
        ? clampDescription(ownDescription)
        : templateDescription,
      path: categoryPath,
      origin: url.origin,
      // nothing to buy yet, so keep it out of the index until it has stock
      robots: isEmpty ? { index: false, follow: true } : undefined,
    }),
    jsonLd: [
      breadcrumbJsonLd(
        categoryTrail(path, m.products_breadcrumbStore()),
        locale,
        url.origin,
      ),
      ...(unfiltered.data.length > 0
        ? [
            collectionPageJsonLd({
              name: heading,
              description: ownDescription ?? templateDescription,
              path: categoryPath,
              products: unfiltered.data,
              locale,
              origin: url.origin,
            }),
          ]
        : []),
    ],
  };
};
