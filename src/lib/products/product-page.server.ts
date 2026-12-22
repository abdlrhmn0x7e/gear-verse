import { renderToHTMLString } from "@tiptap/static-renderer/pm/html-string";
import type { JSONContent } from "@tiptap/core";
import { findCategoryPath, getCategoryTree } from "#lib/category-tree.ts";
import { contentExtensions } from "#lib/editor/content-extensions.ts";
import { isAppError } from "#lib/errors/app-error.ts";
import type { Locale } from "#lib/i18n/routing.ts";
import {
  getFeaturedReviews,
  shortReviewerName,
} from "#lib/featured-reviews.ts";
import { app } from "#server/application/index.ts";
import { cached } from "#server/cache.ts";

const RELATED_COUNT = 4;

/**
 * A stored description as HTML, rendered with the editor's own extensions so the browser ships none of the editor.
 * Null when the description is empty.
 */
export function renderDescription(description: JSONContent | null) {
  if (!description || Object.keys(description).length === 0) return null;
  return renderToHTMLString({
    content: description,
    extensions: contentExtensions,
  });
}

/** Up to four products for "You might also like": same category first, then the newest from the rest of the store. */
async function findRelated(
  productId: number,
  categorySlug: string | undefined,
  locale: Locale,
) {
  const [sameCategory, newest] = await Promise.all([
    categorySlug
      ? app.public.products.queries.getPage({
          pageSize: RELATED_COUNT + 1,
          filters: { categories: [categorySlug] },
          locale,
        })
      : null,
    app.public.products.queries.getPage({
      pageSize: RELATED_COUNT * 2,
      locale,
    }),
  ]);
  const seen = new Set([productId]);
  const related = [];
  for (const item of [...(sameCategory?.data ?? []), ...newest.data]) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    related.push(item);
  }
  return related.slice(0, RELATED_COUNT);
}

/** Everything a product page shows, for the live page and the admin preview. */
export async function loadProductDetails(
  slug: string,
  locale: Locale,
  preview = false,
) {
  const [{ description, ...product }, tree] = await Promise.all([
    app.public.products.queries.findBySlug(slug, locale, preview),
    getCategoryTree(),
  ]);
  // the whole path, root first, for the breadcrumbs
  const categoryPath = findCategoryPath(
    tree,
    (node) => node.id === product.categoryId,
  ).map(({ id, slug, name, fallback }) => ({ id, slug, name, fallback }));
  return {
    product,
    categoryPath,
    descriptionHtml: renderDescription(description),
    related: await findRelated(product.id, categoryPath.at(-1)?.slug, locale),
  };
}

/**
 * The live product page's data, or null for unpublished, archived and unknown slugs. Every product write expires
 * "recent-products" (the related products read the newest in the store) and "sitemap" (publishing clears a cached
 * miss), every review write expires "reviews", which the rating in the structured data counts, and moving a category
 * expires "categories-menu", which the breadcrumbs follow.
 */
export function getProductPage(slug: string, locale: Locale) {
  return cached(
    // v2: entries cached before products had Arabic SEO fields carry the English override under /ar
    `product-page:v2:${slug}:${locale}`,
    ["recent-products", "sitemap", "reviews", "categories-menu"],
    async () => {
      try {
        const metadata = await app.public.products.queries.findMetadata(
          slug,
          locale,
        );
        return {
          metadata,
          ...(await loadProductDetails(slug, locale)),
        };
      } catch (error) {
        if (isAppError(error) && error.kind === "NOT_FOUND") return null;
        throw error;
      }
    },
  );
}

/**
 * The product's reviews, or when it has none, up to three from across the store, labelled as such, so the section
 * still reassures.
 */
export function getProductReviews(productId: number) {
  return cached(
    `product-reviews:${productId}`,
    // "recent-products" for the other products' reviews, which must link to products still on the store
    ["reviews", "recent-products"],
    async () => {
      const reviews = await app.public.reviews.queries.findAll(productId);
      return {
        reviews,
        // "Omar M.", shortened here so the full name of someone who reviewed other gear never reaches this page
        otherReviews:
          reviews.length === 0
            ? (await getFeaturedReviews(3)).map((review) => ({
                ...review,
                name: shortReviewerName(review.name),
              }))
            : [],
      };
    },
  );
}
