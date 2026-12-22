import { sql } from "drizzle-orm";
import { orderItems, orders, reviews } from "#server/db/schema/index.ts";

/**
 * True when the reviewer received the product they reviewed: an order of theirs for it was delivered or refunded.
 * An order still open or cancelled proves nothing. Needs `reviews` in the query.
 */
export const isVerifiedPurchase = sql<boolean>`exists (
  select 1
  from ${orderItems}
  join ${orders} on ${orders.id} = ${orderItems.orderId}
  where ${orders.userId} = ${reviews.userId}
    and ${orderItems.productId} = ${reviews.productId}
    and coalesce(${orderItems.status}, ${orders.status}) in ('DELIVERED', 'REFUNDED')
)`;
