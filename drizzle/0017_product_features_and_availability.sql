ALTER TABLE "products" ADD COLUMN "feature_tags" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "coming_soon" boolean DEFAULT false NOT NULL;