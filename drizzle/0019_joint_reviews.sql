ALTER TABLE "buyer_reviews" ALTER COLUMN "product_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "buyer_reviews" ADD COLUMN "product_ids" bigint[];--> statement-breakpoint
ALTER TABLE "buyer_reviews" ADD COLUMN "original" jsonb;--> statement-breakpoint
ALTER TABLE "store_settings" ADD COLUMN "review_message_templates" jsonb;--> statement-breakpoint
CREATE UNIQUE INDEX "buyer_reviews_joint_order_id_unique" ON "buyer_reviews" USING btree ("order_id") WHERE "buyer_reviews"."product_ids" IS NOT NULL;--> statement-breakpoint
ALTER TABLE "buyer_reviews" ADD CONSTRAINT "buyer_reviews_one_product_or_many" CHECK (("buyer_reviews"."product_id" IS NULL) <> ("buyer_reviews"."product_ids" IS NULL) AND cardinality("buyer_reviews"."product_ids") > 1);