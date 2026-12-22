CREATE TYPE "public"."buyer_review_status" AS ENUM('INVITED', 'PENDING', 'APPROVED', 'REJECTED');--> statement-breakpoint
CREATE TYPE "public"."review_order_type" AS ENUM('IN_STOCK', 'BACKORDER');--> statement-breakpoint
CREATE TYPE "public"."review_rejection" AS ENUM('SPAM', 'ABUSE');--> statement-breakpoint
CREATE TABLE "buyer_reviews" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "buyer_reviews_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"token" text NOT NULL,
	"expires_at" timestamp NOT NULL,
	"status" "buyer_review_status" DEFAULT 'INVITED' NOT NULL,
	"product_id" bigint NOT NULL,
	"order_id" bigint,
	"order_type" "review_order_type" NOT NULL,
	"confirmed_on" date,
	"delivered_on" date,
	"rating" integer,
	"comment" text,
	"name" text,
	"governorate" "address_governorates",
	"photos" text[] DEFAULT '{}'::text[] NOT NULL,
	"submitted_at" timestamp,
	"rejection" "review_rejection",
	"reply" text,
	"featured" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "buyer_reviews_token_unique" UNIQUE("token"),
	CONSTRAINT "buyer_reviews_rating_range" CHECK ("buyer_reviews"."rating" BETWEEN 1 AND 5),
	CONSTRAINT "buyer_reviews_submitted_complete" CHECK ("buyer_reviews"."status" = 'INVITED' OR ("buyer_reviews"."rating" IS NOT NULL AND "buyer_reviews"."comment" IS NOT NULL AND "buyer_reviews"."name" IS NOT NULL AND "buyer_reviews"."governorate" IS NOT NULL AND "buyer_reviews"."submitted_at" IS NOT NULL)),
	CONSTRAINT "buyer_reviews_featured_approved" CHECK (NOT "buyer_reviews"."featured" OR "buyer_reviews"."status" = 'APPROVED'),
	CONSTRAINT "buyer_reviews_dates_in_order" CHECK ("buyer_reviews"."delivered_on" >= "buyer_reviews"."confirmed_on")
);
--> statement-breakpoint
ALTER TABLE "order_items" ADD COLUMN "delivered_on" date;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "confirmed_on" date;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "delivered_on" date;--> statement-breakpoint
ALTER TABLE "store_settings" ADD COLUMN "google_review_url" text;--> statement-breakpoint
ALTER TABLE "buyer_reviews" ADD CONSTRAINT "buyer_reviews_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "buyer_reviews" ADD CONSTRAINT "buyer_reviews_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "buyer_reviews_order_id_product_id_unique" ON "buyer_reviews" USING btree ("order_id","product_id");--> statement-breakpoint
CREATE INDEX "buyer_reviews_product_id_idx" ON "buyer_reviews" USING btree ("product_id");