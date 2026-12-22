import type { Locale } from "#lib/i18n/routing.ts";
import {
  getFeaturedReviews,
  shortReviewerName,
} from "#lib/featured-reviews.ts";
import { getDiscountPercentage } from "#lib/products/stock.ts";
import { app } from "#server/application/index.ts";
import { cached } from "#server/cache.ts";

// hero.svelte lays out a row of three and pages through more
const HERO_PRODUCT_COUNT = 3;
const MORE_PRODUCT_COUNT = 4;

/** Every pinned product the home row can carry; there are only ever a handful. */
const PINNED_LIMIT = 24;

/**
 * The hero row: every in-stock pinned product in the admin's order, and when fewer than three are pinned, the newest
 * products to fill it to three.
 */
async function getHeroProducts(locale: Locale) {
  const page = await app.public.products.queries.getPage({
    pageSize: PINNED_LIMIT,
    sortBy: "trending",
    locale,
  });
  const pinned = page.data.filter((product) => product.trending);
  if (pinned.length >= HERO_PRODUCT_COUNT) return pinned;
  return page.data.slice(0, HERO_PRODUCT_COUNT);
}

/** Root categories that have at least one product in stock, each with its chosen cover or else its newest product's photo. */
async function getCategoryCovers(locale: Locale) {
  const categories = await app.public.categories.queries.findRoots(locale);
  const covers = await Promise.all(
    categories.map(async ({ slug, name, fallback, coverUrl }) => {
      const page = await app.public.products.queries.getPage({
        pageSize: 1,
        filters: { categories: [slug] },
        locale,
      });
      const product = page.data[0];
      return product
        ? {
            category: { slug, name, fallback },
            imageUrl: coverUrl ?? product.thumbnailUrl,
          }
        : null;
    }),
  );
  return covers.filter((cover) => cover !== null);
}

/**
 * Everything the home page shows from the catalog. Product writes expire "recent-products" (every section reads the
 * newest or pinned products), moving a category expires "categories-menu" and brand edits expire "brands".
 */
function getCatalog(locale: Locale) {
  return cached(
    `home-page:${locale}`,
    ["recent-products", "categories-menu", "brands", "reviews"],
    async () => {
      const [hero, latest, covers, brands] = await Promise.all([
        getHeroProducts(locale),
        // newest in-stock products, enough for one desktop row of four after whatever the hero row already shows
        app.public.products.queries.getPage({
          pageSize: HERO_PRODUCT_COUNT + MORE_PRODUCT_COUNT,
          locale,
        }),
        getCategoryCovers(locale),
        app.public.brands.queries.findAll(),
      ]);

      const inHero = new Set(hero.map((product) => product.id));
      // the newest pick with the biggest saving, so the "worth the money" tile shows a real price rather than a claim
      const pick = [...latest.data].sort(
        (a, b) =>
          getDiscountPercentage(b.price, b.strikeThroughPrice) -
          getDiscountPercentage(a.price, a.strikeThroughPrice),
      )[0];

      return {
        hero,
        more: latest.data
          .filter((product) => !inHero.has(product.id))
          .slice(0, MORE_PRODUCT_COUNT),
        covers,
        pick: pick && {
          title: pick.title,
          price: pick.price,
          strikeThroughPrice: pick.strikeThroughPrice,
          thumbnailUrl: pick.thumbnailUrl,
        },
        brands,
      };
    },
  );
}

/** The home page's data: the same for every visitor, so the page can be cached at the edge. */
export async function getHomePage(locale: Locale) {
  const [catalog, reviews] = await Promise.all([
    getCatalog(locale),
    getFeaturedReviews(4),
  ]);
  return {
    ...catalog,
    // "Omar M.", shortened here so a reviewer's full name never reaches the page
    reviews: reviews.map((review) => ({
      ...review,
      name: shortReviewerName(review.name),
    })),
  };
}

export type HomePage = Awaited<ReturnType<typeof getHomePage>>;
