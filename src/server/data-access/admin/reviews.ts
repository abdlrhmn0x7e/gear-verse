import { and, desc, eq, inArray, ne, not, sql } from "drizzle-orm";
import { db } from "#server/db/index.ts";
import {
  buyerReviews,
  media,
  orderItems,
  orders,
  products,
} from "#server/db/schema/index.ts";

type NewLink = typeof buyerReviews.$inferInsert;
type ReviewStatus = NonNullable<NewLink["status"]>;

export const _reviews = {
  queries: {
    // shortcut: every link and review at once, as the brands and users lists do; page it when there are thousands
    findAll: async () => {
      return db
        .select({
          id: buyerReviews.id,
          status: buyerReviews.status,
          token: buyerReviews.token,
          expiresAt: buyerReviews.expiresAt,
          orderId: buyerReviews.orderId,
          orderType: buyerReviews.orderType,
          confirmedOn: buyerReviews.confirmedOn,
          deliveredOn: buyerReviews.deliveredOn,
          rating: buyerReviews.rating,
          comment: buyerReviews.comment,
          name: buyerReviews.name,
          governorate: buyerReviews.governorate,
          photos: buyerReviews.photos,
          submittedAt: buyerReviews.submittedAt,
          rejection: buyerReviews.rejection,
          reply: buyerReviews.reply,
          featured: buyerReviews.featured,
          createdAt: buyerReviews.createdAt,
          product: {
            id: products.id,
            title: products.title,
            slug: products.slug,
            thumbnailUrl: media.url,
          },
        })
        .from(buyerReviews)
        .innerJoin(products, eq(products.id, buyerReviews.productId))
        .leftJoin(media, eq(media.id, products.thumbnailMediaId))
        .orderBy(
          desc(
            sql`coalesce(${buyerReviews.submittedAt}, ${buyerReviews.createdAt})`,
          ),
          desc(buyerReviews.id),
        );
    },

    /**
     * The products the customer has received on this order, once each even when they bought several variants, with the
     * link already made for it and what a new one should say about the order.
     */
    findOrderItems: async (orderId: number) => {
      const status = sql`coalesce(${orderItems.status}, ${orders.status})`;
      return db
        .select({
          productId: products.id,
          title: products.title,
          orderType: sql<
            "IN_STOCK" | "BACKORDER"
          >`case when bool_or(${orderItems.backorderedQuantity} > 0) then 'BACKORDER' else 'IN_STOCK' end`,
          confirmedOn: orders.confirmedOn,
          deliveredOn: sql<
            string | null
          >`max(coalesce(${orderItems.deliveredOn}, ${orders.deliveredOn}))`,
          link: {
            id: buyerReviews.id,
            status: buyerReviews.status,
            token: buyerReviews.token,
            expiresAt: buyerReviews.expiresAt,
          },
        })
        .from(orders)
        .innerJoin(orderItems, eq(orderItems.orderId, orders.id))
        .innerJoin(products, eq(products.id, orderItems.productId))
        .leftJoin(
          buyerReviews,
          and(
            eq(buyerReviews.orderId, orders.id),
            eq(buyerReviews.productId, products.id),
          ),
        )
        .where(
          and(
            eq(orders.id, orderId),
            ne(orders.status, "CANCELLED"),
            sql`${status} in ('DELIVERED', 'REFUNDED')`,
            eq(products.published, true),
            not(products.archived),
          ),
        )
        .groupBy(orders.id, products.id, buyerReviews.id)
        .orderBy(products.id);
    },
  },

  mutations: {
    /** Makes a link, or replaces the order item's unused one. Undefined when that item already has its review. */
    saveLink: async (link: NewLink) => {
      const { token, expiresAt, orderType, confirmedOn, deliveredOn } = link;
      return db
        .insert(buyerReviews)
        .values(link)
        .onConflictDoUpdate({
          target: [buyerReviews.orderId, buyerReviews.productId],
          set: { token, expiresAt, orderType, confirmedOn, deliveredOn },
          setWhere: eq(buyerReviews.status, "INVITED"),
        })
        .returning({ id: buyerReviews.id })
        .then(([saved]) => saved);
    },

    /** Changes a review that is in one of the `from` statuses. Undefined when there's no such review. */
    update: async (
      id: number,
      changes: Partial<NewLink>,
      from?: ReviewStatus[],
    ) => {
      return db
        .update(buyerReviews)
        .set(changes)
        .where(
          and(
            eq(buyerReviews.id, id),
            from && inArray(buyerReviews.status, from),
          ),
        )
        .returning({ id: buyerReviews.id })
        .then(([saved]) => saved);
    },
  },
};
