import { eq, sql } from "drizzle-orm";
import { SHIPPING_RATES } from "#lib/shipping-rates.ts";
import type { Tx } from "#server/db/index.ts";
import { addresses, orderItems, orders } from "#server/db/schema/index.ts";
import { orderLineUnitPrice } from "./unit-prices";

/** Add the stored fee once per order. Legacy orders show the items subtotal. */
export const orderTotal =
  sql<number>`SUM(${orderItems.quantity} * ${orderLineUnitPrice}) + coalesce(${orders.shippingFee}, 0)`.mapWith(
    Number,
  );

/** Price a saved address on the server before storing the fee with the order. */
export async function shippingFeeForAddress(tx: Tx, addressId: number) {
  const [address] = await tx
    .select({ governorate: addresses.governorate })
    .from(addresses)
    .where(eq(addresses.id, addressId));
  if (!address) throw new Error(`No delivery address with id ${addressId}`);
  return SHIPPING_RATES[address.governorate];
}
