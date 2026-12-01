CREATE TYPE "public"."booking_status" AS ENUM('confirmed', 'in_progress', 'completed', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."catalog_kind" AS ENUM('service', 'frequency', 'item', 'extra');--> statement-breakpoint
CREATE TYPE "public"."role" AS ENUM('admin', 'employee', 'customer');--> statement-breakpoint
CREATE TABLE "appointment_windows" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"zip" char(5) NOT NULL,
	"service_id" uuid NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone NOT NULL,
	"capacity" integer NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	CONSTRAINT "window_capacity_positive" CHECK ("appointment_windows"."capacity" > 0),
	CONSTRAINT "window_chronological" CHECK ("appointment_windows"."ends_at" > "appointment_windows"."starts_at")
);
--> statement-breakpoint
CREATE TABLE "bookings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"request_id" uuid NOT NULL,
	"request_hash" text NOT NULL,
	"window_id" uuid NOT NULL,
	"customer_id" uuid,
	"employee_id" uuid,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"phone" text NOT NULL,
	"address" text NOT NULL,
	"notes" text NOT NULL,
	"lines" jsonb NOT NULL,
	"currency" char(3) NOT NULL,
	"total" integer NOT NULL,
	"terms_url" text NOT NULL,
	"sms_consent" boolean NOT NULL,
	"status" "booking_status" DEFAULT 'confirmed' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "bookings_request_id_unique" UNIQUE("request_id"),
	CONSTRAINT "booking_total_nonnegative" CHECK ("bookings"."total" >= 0)
);
--> statement-breakpoint
CREATE TABLE "catalog" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kind" "catalog_kind" NOT NULL,
	"name" text NOT NULL,
	"price" integer NOT NULL,
	"max_quantity" integer DEFAULT 1 NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "catalog_price_nonnegative" CHECK ("catalog"."price" >= 0),
	CONSTRAINT "catalog_quantity_positive" CHECK ("catalog"."max_quantity" > 0)
);
--> statement-breakpoint
CREATE TABLE "service_areas" (
	"zip" char(5) PRIMARY KEY NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	CONSTRAINT "service_area_zip_format" CHECK ("service_areas"."zip" ~ '^[0-9]{5}$')
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"role" "role" DEFAULT 'customer' NOT NULL,
	"email_verified_at" timestamp with time zone,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "appointment_windows" ADD CONSTRAINT "appointment_windows_zip_service_areas_zip_fk" FOREIGN KEY ("zip") REFERENCES "public"."service_areas"("zip") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "appointment_windows" ADD CONSTRAINT "appointment_windows_service_id_catalog_id_fk" FOREIGN KEY ("service_id") REFERENCES "public"."catalog"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_window_id_appointment_windows_id_fk" FOREIGN KEY ("window_id") REFERENCES "public"."appointment_windows"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_customer_id_users_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_employee_id_users_id_fk" FOREIGN KEY ("employee_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "window_availability" ON "appointment_windows" USING btree ("zip","service_id","starts_at");--> statement-breakpoint
CREATE INDEX "booking_window_status" ON "bookings" USING btree ("window_id","status");--> statement-breakpoint
CREATE INDEX "booking_customer" ON "bookings" USING btree ("customer_id");--> statement-breakpoint
CREATE INDEX "booking_employee" ON "bookings" USING btree ("employee_id");