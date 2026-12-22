import { and, desc, eq, gte, not, sql } from "drizzle-orm";
import { db } from "#server/db/index.ts";
import { products, reviews, users } from "#server/db/schema/index.ts";
import { isVerifiedPurchase } from "../common/verified-purchase";

type NewReview = typeof reviews.$inferInsert;
type UpdateReview = Partial<NewReview>;

/** Shorter comments ("good", "10/10") say little to someone deciding, so the store-wide picks skip them. */
const FEATURED_MIN_COMMENT_LENGTH = 20;

export const _reviews = {
  queries: {
    /**
     * The newest 4- and 5-star reviews with something to say, on live products, from signed-up customers who bought
     * them.
     */
    findFeatured: async (limit: number) => {
      return db
        .select({
          id: reviews.id,
          rating: reviews.rating,
          comment: reviews.comment,
          name: users.name,
          product: { title: products.title, slug: products.slug },
        })
        .from(reviews)
        .innerJoin(users, eq(reviews.userId, users.id))
        .innerJoin(products, eq(reviews.productId, products.id))
        .where(
          and(
            gte(reviews.rating, 4),
            products.published,
            not(products.archived),
            isVerifiedPurchase,
            sql`coalesce(${users.isAnonymous}, false) = false`,
            sql`char_length(trim(${reviews.comment})) >= ${FEATURED_MIN_COMMENT_LENGTH}`,
          ),
        )
        .orderBy(desc(reviews.createdAt), desc(reviews.id))
        .limit(limit);
    },

    findAll: async (productId: number) => {
      return db
        .select({
          id: reviews.id,
          rating: reviews.rating,
          comment: reviews.comment,
          createdAt: reviews.createdAt,
          user: {
            id: users.id,
            name: users.name,
            image: users.image,
            verifiedPurchaser: isVerifiedPurchase,
          },
        })
        .from(reviews)
        .leftJoin(users, eq(reviews.userId, users.id))
        .where(eq(reviews.productId, productId))
        .orderBy(desc(reviews.createdAt), desc(reviews.id));
    },
  },
  mutations: {
    create: async (review: NewReview) => {
      return db.insert(reviews).values(review);
    },

    update: async (id: number, userId: number, review: UpdateReview) => {
      return db
        .update(reviews)
        .set(review)
        .where(and(eq(reviews.userId, userId), eq(reviews.id, id)))
        .returning({ id: reviews.id })
        .then(([review]) => review);
    },

    delete: async (id: number, userId: number) => {
      return db
        .delete(reviews)
        .where(and(eq(reviews.userId, userId), eq(reviews.id, id)))
        .returning({ id: reviews.id })
        .then(([review]) => review);
    },
  },
};
