import { and, desc, eq, gt, sql } from "drizzle-orm";
import type { PgColumn } from "drizzle-orm/pg-core";
import type { SubmitReviewInput } from "#lib/schemas/entities/reviews.ts";
import { db } from "#server/db/index.ts";
import { buyerReviews, media, products } from "#server/db/schema/index.ts";

/** A column the table's checks fill in before a review leaves INVITED, so it's never null on an approved one. */
const filled = <C extends PgColumn>(column: C) =>
  sql`${column}`.mapWith(column);

const approved = eq(buyerReviews.status, "APPROVED");
const live = sql<boolean>`(${products.published} and not ${products.archived})`;
const newestFirst = [desc(buyerReviews.submittedAt), desc(buyerReviews.id)];

/** What the site shows of a review. The link's token and the order stay out of it. */
const publicReview = {
  id: buyerReviews.id,
  rating: filled(buyerReviews.rating),
  comment: filled(buyerReviews.comment),
  name: filled(buyerReviews.name),
  governorate: filled(buyerReviews.governorate),
  photos: buyerReviews.photos,
  submittedAt: filled(buyerReviews.submittedAt),
  reply: buyerReviews.reply,
  orderType: buyerReviews.orderType,
  /** from confirmation to delivery; null for in-stock orders and when a date is missing */
  days: sql<
    number | null
  >`case when ${buyerReviews.orderType} = 'BACKORDER' then ${buyerReviews.deliveredOn} - ${buyerReviews.confirmedOn} end`,
};
const reviewedProduct = { title: products.title, slug: products.slug, live };

export const _reviews = {
  queries: {
    findAll: async (productId: number) => {
      return db
        .select(publicReview)
        .from(buyerReviews)
        .where(and(approved, eq(buyerReviews.productId, productId)))
        .orderBy(...newestFirst);
    },

    /** The ones an admin picked, on products still on the store. */
    findFeatured: async (limit: number) => {
      return db
        .select({ ...publicReview, product: reviewedProduct })
        .from(buyerReviews)
        .innerJoin(products, eq(products.id, buyerReviews.productId))
        .where(and(approved, eq(buyerReviews.featured, true), live))
        .orderBy(...newestFirst)
        .limit(limit);
    },

    /** Over every approved review in the store; the average is null while there are none. */
    summarize: async () => {
      return db
        .select({
          average: sql<number | null>`avg(${buyerReviews.rating})::float`,
          count: sql<number>`count(*)::int`,
        })
        .from(buyerReviews)
        .where(approved)
        .then(([summary]) => summary!);
    },

    getPage: async ({ page, pageSize }: { page: number; pageSize: number }) => {
      const [reviews, count] = await Promise.all([
        db
          .select({ ...publicReview, product: reviewedProduct })
          .from(buyerReviews)
          .innerJoin(products, eq(products.id, buyerReviews.productId))
          .where(approved)
          .orderBy(...newestFirst)
          .limit(pageSize)
          .offset((page - 1) * pageSize),
        db.$count(buyerReviews, approved),
      ]);
      return { reviews, count };
    },

    findLink: async (token: string) => {
      return db
        .select({
          status: buyerReviews.status,
          expiresAt: buyerReviews.expiresAt,
          product: {
            title: products.title,
            slug: products.slug,
            thumbnailUrl: media.url,
            live,
          },
        })
        .from(buyerReviews)
        .innerJoin(products, eq(products.id, buyerReviews.productId))
        .leftJoin(media, eq(media.id, products.thumbnailMediaId))
        .where(eq(buyerReviews.token, token))
        .then(([link]) => link);
    },
  },

  mutations: {
    /**
     * Spends the link on this review. False when it is used, expired or unknown. The row stays locked while the photos
     * upload: a second copy of the form waits here, then finds the link spent before it uploads anything, and a failed
     * upload leaves the link open for another try.
     */
    submit: async (
      token: string,
      review: SubmitReviewInput,
      uploadPhotos: () => Promise<string[]>,
    ) => {
      return db.transaction(async (tx) => {
        const now = new Date();
        const [link] = await tx
          .select({ id: buyerReviews.id })
          .from(buyerReviews)
          .where(
            and(
              eq(buyerReviews.token, token),
              eq(buyerReviews.status, "INVITED"),
              gt(buyerReviews.expiresAt, now),
            ),
          )
          .for("update");
        if (!link) return false;

        await tx
          .update(buyerReviews)
          .set({
            ...review,
            photos: await uploadPhotos(),
            status: "PENDING",
            submittedAt: now,
          })
          .where(eq(buyerReviews.id, link.id));
        return true;
      });
    },
  },
};
