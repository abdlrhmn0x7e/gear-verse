import { oneOf, integer, sortBy } from "#lib/query-params.ts";
import { reviewLinkState } from "#lib/reviews/review.ts";
import type { RouterOutput } from "#lib/trpc.ts";

export type ReviewRow =
  RouterOutput["admin"]["reviews"]["queries"]["findAll"][number];

export const reviewsKey = ["admin", "reviews", "findAll"] as const;

export const reviewStatuses = [
  "PENDING",
  "APPROVED",
  "REJECTED",
  "INVITED",
  "EXPIRED",
] as const;
export type ReviewStatus = (typeof reviewStatuses)[number];

export const reviewStatusMap = {
  PENDING: { label: "To approve", variant: "warning" },
  APPROVED: { label: "Approved", variant: "success" },
  REJECTED: { label: "Rejected", variant: "error" },
  INVITED: { label: "Link sent", variant: "secondary" },
  EXPIRED: { label: "Link expired", variant: "outline" },
} as const;

export const reviewsQuery = {
  status: oneOf(reviewStatuses),
  /** The review the drawer shows. */
  reviewId: integer,
  sort: sortBy(["rating", "createdAt"]),
  page: integer.default(1),
};

/** The saved status, except that an unused link past its date reads as expired. */
export function reviewStatus(
  review: Pick<ReviewRow, "status" | "expiresAt">,
): ReviewStatus {
  return reviewLinkState(review) === "expired" ? "EXPIRED" : review.status;
}

/** The day on the admin's own calendar, as a date input holds it: "2026-12-22". */
export const toDay = (date: Date) => date.toLocaleDateString("en-CA");

/** The product, or "Whole order, 3 items". */
export function reviewTitle({ products }: Pick<ReviewRow, "products">) {
  return products.length > 1
    ? `Whole order, ${products.length} items`
    : (products[0]?.title ?? "Deleted product");
}

/** "Backorder, 12 days", from confirmation to delivery, as the store counts them. */
export function orderTypeLabel({
  orderType,
  confirmedOn,
  deliveredOn,
}: Pick<ReviewRow, "orderType" | "confirmedOn" | "deliveredOn">) {
  if (orderType === "IN_STOCK") return "In stock";
  if (!confirmedOn || !deliveredOn) return "Backorder";
  // both are midnight UTC, so the difference is whole days
  const days = (Date.parse(deliveredOn) - Date.parse(confirmedOn)) / 86_400_000;
  return `Backorder, ${days} ${days === 1 ? "day" : "days"}`;
}
