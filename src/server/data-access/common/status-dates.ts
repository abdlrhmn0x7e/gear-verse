import type { OrderStatus } from "#lib/schemas/entities/order.ts";

/**
 * The dates a status change writes on an order. A buyer review counts its days from confirmation to delivery, so both
 * are kept as they happen. `from` is undefined for a new order.
 */
export function statusDates<T>(
  from: OrderStatus | undefined,
  to: OrderStatus | undefined,
  today: T,
): { confirmedOn?: T; deliveredOn?: T } {
  if (to === undefined || to === from) return {};
  if (to === "DELIVERED") return { deliveredOn: today };
  // stepping back to Confirmed fixes a mistake, so the day it was first confirmed stays
  const steppedBack =
    from === "SHIPPED" || from === "DELIVERED" || from === "REFUNDED";
  return to === "CONFIRMED" && !steppedBack ? { confirmedOn: today } : {};
}
