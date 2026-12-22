import { and, desc, eq, ne, not, sql } from "drizzle-orm";
import { db } from "#server/db/index.ts";
import {
  media,
  orderItems,
  orders,
  products,
  reviews,
} from "#server/db/schema/index.ts";

/** One review per product, even when the customer bought several variants. */
export async function orderReviewProducts(userId: number, orderId?: number) {
  const eligible = and(
    eq(orders.userId, userId),
    ne(orders.status, "CANCELLED"),
    sql`coalesce(${orderItems.status}, ${orders.status}) in ('DELIVERED', 'REFUNDED')`,
    eq(products.published, true),
    not(products.archived),
  );
  const latest = db
    .select({ id: orders.id })
    .from(orders)
    .innerJoin(orderItems, eq(orderItems.orderId, orders.id))
    .innerJoin(products, eq(products.id, orderItems.productId))
    .where(eligible)
    .orderBy(desc(orders.createdAt), desc(orders.id))
    .limit(1);

  return db
    .selectDistinct({
      orderId: orders.id,
      productId: products.id,
      title: products.title,
      slug: products.slug,
      thumbnailUrl: media.url,
      reviewed: sql<boolean>`${reviews.id} is not null`,
    })
    .from(orders)
    .innerJoin(orderItems, eq(orderItems.orderId, orders.id))
    .innerJoin(products, eq(products.id, orderItems.productId))
    .leftJoin(media, eq(media.id, products.thumbnailMediaId))
    .leftJoin(
      reviews,
      and(
        eq(reviews.productId, products.id),
        eq(reviews.userId, orders.userId),
      ),
    )
    .where(
      and(
        eligible,
        orderId === undefined ? eq(orders.id, latest) : eq(orders.id, orderId),
      ),
    )
    .orderBy(products.id);
}
