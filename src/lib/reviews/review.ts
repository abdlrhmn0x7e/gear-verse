/** What a buyer may send. No zod here, so the public form can import it without shipping the schemas. */
export const REVIEW_LIMITS = {
  comment: 2000,
  name: 40,
  photos: 3,
  photoBytes: 10 * 1024 * 1024,
};

export const REVIEW_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

/** How long a review link stays open. */
export const REVIEW_LINK_DAYS = 90;

export const reviewLinkPath = (token: string) => `/review/${token}`;

/** Whether the buyer can still use the link: open, spent on a review, or too old. */
export function reviewLinkState(
  link: { status: string; expiresAt: Date },
  now = new Date(),
) {
  if (link.status !== "INVITED") return "used";
  return link.expiresAt > now ? "open" : "expired";
}

/** What `review-summary.svelte` shows for these reviews. There must be at least one. */
export const summarizeRatings = (reviews: { rating: number }[]) => ({
  average:
    reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length,
  count: reviews.length,
});
