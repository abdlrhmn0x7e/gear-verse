import { and, desc, eq, inArray, isNotNull, ne, not, sql } from "drizzle-orm";
import { db } from "#server/db/index.ts";
import {
  buyerReviews,
  orderItems,
  orders,
  products,
} from "#server/db/schema/index.ts";
import { closeOtherLinks, reviewProducts } from "../common/review-products.ts";

type NewLink = typeof buyerReviews.$inferInsert;
type ReviewStatus = NonNullable<NewLink["status"]>;

const link = {
  id: buyerReviews.id,
  status: buyerReviews.status,
  token: buyerReviews.token,
  expiresAt: buyerReviews.expiresAt,
};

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
          original: buyerReviews.original,
          createdAt: buyerReviews.createdAt,
          products: reviewProducts,
        })
        .from(buyerReviews)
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
          link,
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

    /** The order's one link for everything in it, if it was made. */
    findJointLink: async (orderId: number) => {
      return db
        .select({ ...link, products: reviewProducts })
        .from(buyerReviews)
        .where(
          and(
            eq(buyerReviews.orderId, orderId),
            isNotNull(buyerReviews.productIds),
          ),
        )
        .then(([joint]) => joint ?? null);
    },
  },

  mutations: {
    /**
     * Makes a link, or a whole review, in place of the unused link of the same order item, or of the same whole order.
     * Undefined when that already has its review.
     */
    create: async (review: NewLink) => {
      return db
        .insert(buyerReviews)
        .values(review)
        .onConflictDoUpdate({
          ...(review.productIds
            ? {
                target: buyerReviews.orderId,
                targetWhere: isNotNull(buyerReviews.productIds),
              }
            : { target: [buyerReviews.orderId, buyerReviews.productId] }),
          set: review,
          setWhere: eq(buyerReviews.status, "INVITED"),
        })
        .returning({ id: buyerReviews.id })
        .then(([saved]) => saved);
    },

    closeOtherLinks: (id: number) => closeOtherLinks(db, id),

    /** Changes what a review says. The first time, what the customer sent is kept beside it. */
    edit: async (id: number, changes: Partial<NewLink>) => {
      const { rating, comment, name, governorate, photos, submittedAt } =
        buyerReviews;
      return db
        .update(buyerReviews)
        .set({
          ...changes,
          original: sql`coalesce(${buyerReviews.original}, jsonb_build_object('rating', ${rating}, 'comment', ${comment}, 'name', ${name}, 'governorate', ${governorate}, 'photos', ${photos}, 'submittedAt', ${submittedAt}))`,
        })
        .where(and(eq(buyerReviews.id, id), ne(buyerReviews.status, "INVITED")))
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
