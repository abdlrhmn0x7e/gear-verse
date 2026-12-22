import type { OrderStatus } from "#lib/schemas/entities/order.ts";

/** Keep the URL shareable. The product page resolves the visitor's own review. */
export function productReviewPath(slug: string) {
  return `/products/${slug}#review`;
}

export function hasReceivedItems(order: {
  status: OrderStatus;
  items: { status: OrderStatus | null }[] | null;
}) {
  return (
    order.status !== "CANCELLED" &&
    !!order.items?.some((item) => {
      const status = item.status ?? order.status;
      return status === "DELIVERED" || status === "REFUNDED";
    })
  );
}
