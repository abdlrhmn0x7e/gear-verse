import { app } from "#server/application/index.ts";
import { cached } from "#server/cache.ts";

export type FeaturedReview = Awaited<
  ReturnType<typeof getFeaturedReviews>
>[number];

/**
 * Real reviews from across the store for the home page, and for products that have none of their own yet.
 * Writing, editing or deleting a review expires the "reviews" tag, as does an order reaching or leaving delivery.
 * Every product write expires "recent-products", so a review never links to a product taken off the store.
 */
export function getFeaturedReviews(limit: number) {
  return cached(
    `featured-reviews:${limit}`,
    ["reviews", "recent-products"],
    () => app.public.reviews.queries.findFeatured(limit),
  );
}

/** "Omar Magdy" becomes "Omar M.": enough to read as a person without putting a full name on the home page. */
export function shortReviewerName(name: string) {
  const [first, ...rest] = name.trim().split(/\s+/);
  const lastInitial = rest.at(-1)?.[0];
  return lastInitial ? `${first} ${lastInitial.toUpperCase()}.` : (first ?? "");
}
