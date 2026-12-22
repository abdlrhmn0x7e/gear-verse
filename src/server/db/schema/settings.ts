import {
  check,
  integer,
  jsonb,
  pgTable,
  smallint,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import type { OrderMessageTemplates } from "#lib/order-message.ts";
import type { ReviewMessageTemplates } from "#lib/reviews/review-message.ts";

/**
 * The store's own details, one row only: the `id = 1` check keeps a second
 * row out, so reads and writes always target id 1. The check names are the
 * ones Postgres gives the table's unnamed checks.
 */
export const storeSettings = pgTable(
  "store_settings",
  {
    id: smallint("id").primaryKey().default(1),

    whatsappNumber: text("whatsapp_number"),
    instagramUrl: text("instagram_url"),
    facebookUrl: text("facebook_url"),
    tiktokUrl: text("tiktok_url"),
    discordUrl: text("discord_url"),
    xUrl: text("x_url"),
    youtubeUrl: text("youtube_url"),
    /** Where the page after a review sends buyers who also want to review the store on Google. */
    googleReviewUrl: text("google_review_url"),

    lowStockThreshold: integer("low_stock_threshold").notNull().default(2),

    /** Who gets an email for each order placed on the store. */
    orderNotificationEmails: text("order_notification_emails")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),

    /** WhatsApp order confirmation messages; `null` until first saved, which means the defaults. */
    orderMessageTemplates: jsonb(
      "order_message_templates",
    ).$type<OrderMessageTemplates>(),
    /** What asks a customer for a review; `null` until first saved, which means the defaults. */
    reviewMessageTemplates: jsonb(
      "review_message_templates",
    ).$type<ReviewMessageTemplates>(),

    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check("store_settings_id_check", sql`${table.id} = 1`),
    check(
      "store_settings_low_stock_threshold_check",
      sql`${table.lowStockThreshold} >= 0`,
    ),
  ],
);
