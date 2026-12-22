import { GOVERNORATES } from "#lib/checkout/governorates.ts";
import type { AddressGovernoratesEnum } from "#lib/schemas/entities/address.ts";
import { app } from "#server/application/index.ts";
import { cached } from "#server/cache.ts";

export const REVIEWS_PAGE_SIZE = 24;

/** Every moderation expires "reviews", and every product write expires "recent-products", which the links follow. */
const TAGS = ["reviews", "recent-products"];

/** The governorate's name in the visitor's language, so the 27 of them stay out of the browser's bundle. */
const localized = <T extends { governorate: AddressGovernoratesEnum }>(
  review: T,
) => ({ ...review, governorate: GOVERNORATES[review.governorate]() });

/** The reviews an admin featured, for the home page and for products that have none of their own yet. */
export async function getFeaturedReviews(limit: number) {
  const reviews = await cached(`featured-reviews:v3:${limit}`, TAGS, () =>
    app.public.reviews.queries.findFeatured(limit),
  );
  return reviews.map(localized);
}

/** The store's average rating and how many approved reviews it comes from. */
export async function getReviewSummary() {
  const { average, count } = await cached("review-summary", TAGS, () =>
    app.public.reviews.queries.summarize(),
  );
  return { average: average ?? 0, count };
}

/**
 * The product's reviews, or when it has none, up to three featured ones from across the store, labelled as such, so
 * the section still reassures.
 */
export async function getProductReviews(productId: number) {
  const reviews = await cached(`product-reviews:v3:${productId}`, TAGS, () =>
    app.public.reviews.queries.findAll(productId),
  );
  return {
    reviews: reviews.map(localized),
    otherReviews: reviews.length === 0 ? await getFeaturedReviews(3) : [],
  };
}

/** One page of every approved review in the store, and how many there are in all. */
export async function getReviewsPage(page: number) {
  const { reviews, count } = await cached(`reviews-page:v2:${page}`, TAGS, () =>
    app.public.reviews.queries.getPage({ page, pageSize: REVIEWS_PAGE_SIZE }),
  );
  return { reviews: reviews.map(localized), count };
}

export type FeaturedReview = Awaited<
  ReturnType<typeof getFeaturedReviews>
>[number];
export type ProductReview = Awaited<
  ReturnType<typeof getProductReviews>
>["reviews"][number];
