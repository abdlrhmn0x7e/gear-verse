import { desc, eq } from "drizzle-orm";
import { db } from "#server/db/index.ts";
import { reviews, users } from "#server/db/schema/index.ts";
import { isVerifiedPurchase } from "../common/verified-purchase";

export const _reviews = {
  queries: {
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
    delete: async (id: number) => {
      return db
        .delete(reviews)
        .where(eq(reviews.id, id))
        .returning({ id: reviews.id })
        .then(([review]) => review);
    },
  },
};
