CREATE TABLE "manufacturing"."distributor_review_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"application_id" uuid NOT NULL,
	"from_status" text NOT NULL,
	"to_status" text NOT NULL,
	"notes" text,
	"reviewed_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."enquiry_notes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"enquiry_id" uuid NOT NULL,
	"author_user_id" uuid,
	"note" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."enquiry_status_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"enquiry_id" uuid NOT NULL,
	"from_status" text NOT NULL,
	"to_status" text NOT NULL,
	"changed_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "platform"."integration_configs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"integration_key" text NOT NULL,
	"display_name" text NOT NULL,
	"category" text NOT NULL,
	"status" text DEFAULT 'not_configured' NOT NULL,
	"public_config" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"updated_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_platform_integration_configs_status" CHECK ("platform"."integration_configs"."status" IN ('not_configured', 'configured', 'verification_pending', 'verified', 'error', 'disabled'))
);
--> statement-breakpoint
CREATE TABLE "platform"."media_assets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"filename" text NOT NULL,
	"storage_key" text NOT NULL,
	"mime_type" text NOT NULL,
	"byte_size" integer NOT NULL,
	"alt_text" text,
	"uploaded_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_platform_media_assets_byte_size" CHECK ("platform"."media_assets"."byte_size" > 0)
);
--> statement-breakpoint
CREATE TABLE "saas"."saas_coupons" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code_normalized" text NOT NULL,
	"product_id" uuid,
	"discount_type" text NOT NULL,
	"discount_value" numeric(12, 2) NOT NULL,
	"valid_from" timestamp with time zone,
	"valid_until" timestamp with time zone,
	"max_uses" integer,
	"status" text DEFAULT 'inactive' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_saas_coupons_discount_type" CHECK ("saas"."saas_coupons"."discount_type" IN ('percentage', 'fixed_inr')),
	CONSTRAINT "chk_saas_coupons_status" CHECK ("saas"."saas_coupons"."status" IN ('active', 'inactive', 'expired')),
	CONSTRAINT "chk_saas_coupons_value_positive" CHECK ("saas"."saas_coupons"."discount_value" > 0)
);
--> statement-breakpoint
CREATE TABLE "saas"."saas_plans" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"product_id" uuid NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"billing_interval" text NOT NULL,
	"currency" text DEFAULT 'INR' NOT NULL,
	"price_inr" numeric(12, 2),
	"trial_days" integer DEFAULT 0 NOT NULL,
	"entitlements" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"usage_limits" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"display_order" integer DEFAULT 0 NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_saas_plans_interval" CHECK ("saas"."saas_plans"."billing_interval" IN ('monthly', 'yearly', 'one_time')),
	CONSTRAINT "chk_saas_plans_status" CHECK ("saas"."saas_plans"."status" IN ('draft', 'published', 'archived'))
);
--> statement-breakpoint
CREATE TABLE "saas"."software_products" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"logo_url" text,
	"external_url" text,
	"support_email" text,
	"features" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"availability_status" text DEFAULT 'planned' NOT NULL,
	"publication_status" text DEFAULT 'draft' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_saas_software_products_pub_status" CHECK ("saas"."software_products"."publication_status" IN ('draft', 'published', 'archived'))
);
--> statement-breakpoint
ALTER TABLE "manufacturing"."distributor_review_history" ADD CONSTRAINT "distributor_review_history_application_id_distributor_applications_id_fk" FOREIGN KEY ("application_id") REFERENCES "manufacturing"."distributor_applications"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."distributor_review_history" ADD CONSTRAINT "distributor_review_history_reviewed_by_users_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."enquiry_notes" ADD CONSTRAINT "enquiry_notes_enquiry_id_public_enquiries_id_fk" FOREIGN KEY ("enquiry_id") REFERENCES "manufacturing"."public_enquiries"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."enquiry_notes" ADD CONSTRAINT "enquiry_notes_author_user_id_users_id_fk" FOREIGN KEY ("author_user_id") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."enquiry_status_history" ADD CONSTRAINT "enquiry_status_history_enquiry_id_public_enquiries_id_fk" FOREIGN KEY ("enquiry_id") REFERENCES "manufacturing"."public_enquiries"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."enquiry_status_history" ADD CONSTRAINT "enquiry_status_history_changed_by_users_id_fk" FOREIGN KEY ("changed_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "platform"."integration_configs" ADD CONSTRAINT "integration_configs_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "platform"."media_assets" ADD CONSTRAINT "media_assets_uploaded_by_users_id_fk" FOREIGN KEY ("uploaded_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "saas"."saas_coupons" ADD CONSTRAINT "saas_coupons_product_id_software_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "saas"."software_products"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "saas"."saas_plans" ADD CONSTRAINT "saas_plans_product_id_software_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "saas"."software_products"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
CREATE UNIQUE INDEX "uq_platform_integration_configs_key" ON "platform"."integration_configs" USING btree ("integration_key");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_platform_media_assets_storage_key" ON "platform"."media_assets" USING btree ("storage_key");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_saas_coupons_code" ON "saas"."saas_coupons" USING btree ("code_normalized");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_saas_plans_code" ON "saas"."saas_plans" USING btree ("code");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_saas_software_products_slug" ON "saas"."software_products" USING btree ("slug");