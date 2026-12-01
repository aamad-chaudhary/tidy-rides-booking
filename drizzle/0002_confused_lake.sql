ALTER TABLE "bookings" ADD COLUMN "tax" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "repeat_months" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "next_cleaning_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "catalog" ADD COLUMN "repeat_months" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "catalog" ADD CONSTRAINT "catalog_repeat_months" CHECK ("catalog"."repeat_months" between 0 and 120 and ("catalog"."kind" = 'frequency' or "catalog"."repeat_months" = 0));