import type { OrderPaymentMethod } from "#lib/orders/status.ts";

/**
 * When the customer pays what. COD prepays the shipping fee and pays the products in cash; ONLINE prepays everything.
 * `shipping` is null until a governorate is picked, and so is every amount that depends on it.
 */
export function paymentBreakdown(
  subtotal: number,
  shipping: number | null,
  paymentMethod: OrderPaymentMethod,
) {
  const total = shipping === null ? null : subtotal + shipping;
  return paymentMethod === "COD"
    ? { total, beforeDispatch: shipping, onDelivery: subtotal }
    : { total, beforeDispatch: total, onDelivery: 0 };
}
