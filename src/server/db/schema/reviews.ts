import {
  bigint,
  check,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { products } from "./products";
import { users } from "./users";

/**
 * The account-based reviews the store had before buyer review links (`buyer_reviews`). It was empty when they replaced
 * it and nothing shows it now. It stays so the release before keeps working; drop it, and its merge in
 * `data-access/public/users.ts`, in a later migration.
 */
export const reviews = pgTable(
  "reviews",
  {
    id: bigint("id", { mode: "number" })
      .primaryKey()
      .generatedAlwaysAsIdentity(),

    productId: bigint("product_id", { mode: "number" })
      .references(() => products.id, { onDelete: "cascade" })
      .notNull(),
    userId: bigint("user_id", { mode: "number" })
      .references(() => users.id)
      .notNull(),

    rating: integer("rating").notNull(),
    comment: text("comment").notNull(),

    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at")
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    uniqueIndex("reviews_product_id_user_id_unique").on(
      table.productId,
      table.userId,
    ),
    check("reviews_rating_range", sql`${table.rating} BETWEEN 1 AND 5`),
  ],
);
