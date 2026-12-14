import type { Order } from "#lib/orders/status.ts";
import { BACKORDER_LEAD_DAYS } from "#lib/utils/cart-stock.ts";
import { cairoDayKey } from "./dashboard-range.ts";

export function surveyCookieName(orderId: number) {
  return `review-email-${orderId}`;
}

/** One business day for handling and two in transit, after sourcing any backordered lines. */
export function estimatedDeliveryDate(
  order: Pick<Order, "createdAt" | "items">,
) {
  const date = new Date(cairoDayKey(order.createdAt));
  if (order.items.some((item) => item.backorderedQuantity > 0)) {
    date.setUTCDate(date.getUTCDate() + BACKORDER_LEAD_DAYS);
  }
  for (let remaining = 3; remaining > 0;) {
    date.setUTCDate(date.getUTCDate() + 1);
    const weekday = date.getUTCDay();
    if (weekday !== 5 && weekday !== 6) remaining--;
  }
  return date.toISOString().slice(0, 10);
}
