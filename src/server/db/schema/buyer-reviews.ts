import {
  bigint,
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { addressGovernoratesEnum } from "./addresses";
import { orders } from "./orders";
import { products } from "./products";

/** What a customer sent, before an admin edited it. */
type OriginalReview = {
  rating: number;
  comment: string;
  name: string;
  governorate: string;
  photos: string[];
  submittedAt: string;
};

export const buyerReviewStatusEnum = pgEnum("buyer_review_status", [
  "INVITED",
  "PENDING",
  "APPROVED",
  "REJECTED",
]);
export const reviewOrderTypeEnum = pgEnum("review_order_type", [
  "IN_STOCK",
  "BACKORDER",
]);
export const reviewRejectionEnum = pgEnum("review_rejection", [
  "SPAM",
  "ABUSE",
]);

/**
 * One row per review link. An admin creates it as INVITED, and the buyer who opens the link fills in the rest, once.
 * A review the buyer sent another way is typed in by an admin, as APPROVED. Nobody else can add a row, so every review
 * comes from a buyer.
 */
export const buyerReviews = pgTable(
  "buyer_reviews",
  {
    id: bigint("id", { mode: "number" })
      .primaryKey()
      .generatedAlwaysAsIdentity(),

    // kept readable, so an admin can copy the same link again. All it opens is one review, which needs approval.
    token: text("token").notNull().unique(),
    expiresAt: timestamp("expires_at").notNull(),
    status: buyerReviewStatusEnum("status").notNull().default("INVITED"),

    // what the review is about: one product, or in `productIds` every product of an order reviewed together
    productId: bigint("product_id", { mode: "number" }).references(
      () => products.id,
      { onDelete: "cascade" },
    ),
    productIds: bigint("product_ids", { mode: "number" }).array(),
    // null for an order taken over chat that isn't in the system
    orderId: bigint("order_id", { mode: "number" }).references(
      () => orders.id,
      { onDelete: "set null" },
    ),
    orderType: reviewOrderTypeEnum("order_type").notNull(),
    confirmedOn: date("confirmed_on"),
    deliveredOn: date("delivered_on"),

    rating: integer("rating"),
    comment: text("comment"),
    name: text("name"),
    governorate: addressGovernoratesEnum("governorate"),
    photos: text("photos")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    // neither form can be sent without ticking the consent box. A review an admin typed in has the day it was sent
    submittedAt: timestamp("submitted_at"),
    // null until an admin edits the review
    original: jsonb("original").$type<OriginalReview>(),

    rejection: reviewRejectionEnum("rejection"),
    reply: text("reply"),
    featured: boolean("featured").notNull().default(false),

    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at")
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    // one link per item of an order; orders outside the system have no id, so they never clash
    uniqueIndex("buyer_reviews_order_id_product_id_unique").on(
      table.orderId,
      table.productId,
    ),
    // and one for the whole order
    uniqueIndex("buyer_reviews_joint_order_id_unique")
      .on(table.orderId)
      .where(sql`${table.productIds} IS NOT NULL`),
    index("buyer_reviews_product_id_idx").on(table.productId),
    check(
      "buyer_reviews_one_product_or_many",
      sql`(${table.productId} IS NULL) <> (${table.productIds} IS NULL) AND cardinality(${table.productIds}) > 1`,
    ),
    check("buyer_reviews_rating_range", sql`${table.rating} BETWEEN 1 AND 5`),
    check(
      "buyer_reviews_submitted_complete",
      sql`${table.status} = 'INVITED' OR (${table.rating} IS NOT NULL AND ${table.comment} IS NOT NULL AND ${table.name} IS NOT NULL AND ${table.governorate} IS NOT NULL AND ${table.submittedAt} IS NOT NULL)`,
    ),
    check(
      "buyer_reviews_featured_approved",
      sql`NOT ${table.featured} OR ${table.status} = 'APPROVED'`,
    ),
    check(
      "buyer_reviews_dates_in_order",
      sql`${table.deliveredOn} >= ${table.confirmedOn}`,
    ),
  ],
);
