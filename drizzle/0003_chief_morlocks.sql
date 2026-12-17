CREATE TABLE "platform"."cms_pages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"summary" text,
	"sections" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"seo_title" text,
	"seo_description" text,
	"status" text DEFAULT 'draft' NOT NULL,
	"published_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_platform_cms_pages_status" CHECK ("platform"."cms_pages"."status" IN ('draft', 'published', 'archived'))
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."distributor_applications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reference_number" text NOT NULL,
	"applicant_name" text NOT NULL,
	"business_name" text NOT NULL,
	"email" text NOT NULL,
	"phone" text NOT NULL,
	"city" text NOT NULL,
	"district" text,
	"state" text NOT NULL,
	"existing_business_type" text NOT NULL,
	"distribution_experience" text,
	"intended_service_area" text NOT NULL,
	"interested_categories" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"additional_info" text,
	"idempotency_key" text,
	"status" text DEFAULT 'pending_review' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_manufacturing_distributor_apps_status" CHECK ("manufacturing"."distributor_applications"."status" IN ('pending_review', 'under_review', 'approved', 'rejected'))
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."public_categories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"display_order" integer DEFAULT 0 NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_manufacturing_public_categories_status" CHECK ("manufacturing"."public_categories"."status" IN ('draft', 'published', 'archived'))
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."public_enquiries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reference_number" text NOT NULL,
	"enquiry_type" text NOT NULL,
	"contact_name" text NOT NULL,
	"business_name" text,
	"email" text NOT NULL,
	"phone" text,
	"business_type" text,
	"city" text,
	"state" text,
	"product_publication_id" uuid,
	"interested_category" text,
	"estimated_quantity" text,
	"quantity_unit" text,
	"preferred_contact_method" text,
	"subject" text,
	"message" text NOT NULL,
	"idempotency_key" text,
	"status" text DEFAULT 'new' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_manufacturing_public_enquiries_type" CHECK ("manufacturing"."public_enquiries"."enquiry_type" IN ('general_contact', 'product_enquiry', 'business_enquiry', 'wholesale_enquiry')),
	CONSTRAINT "chk_manufacturing_public_enquiries_status" CHECK ("manufacturing"."public_enquiries"."status" IN ('new', 'in_review', 'responded', 'closed'))
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."public_products" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"category_id" uuid NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"short_description" text NOT NULL,
	"description" text NOT NULL,
	"specifications" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"material_info" text,
	"packaging_info" text,
	"images" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"variants" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"public_price_inr" numeric(12, 2),
	"seo_title" text,
	"seo_description" text,
	"display_order" integer DEFAULT 0 NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"published_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_manufacturing_public_products_status" CHECK ("manufacturing"."public_products"."status" IN ('draft', 'published', 'archived'))
);
--> statement-breakpoint
CREATE TABLE "platform"."site_settings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"key" text NOT NULL,
	"value" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_platform_site_settings_status" CHECK ("platform"."site_settings"."status" IN ('draft', 'published', 'archived'))
);
--> statement-breakpoint
ALTER TABLE "manufacturing"."public_enquiries" ADD CONSTRAINT "public_enquiries_product_publication_id_public_products_id_fk" FOREIGN KEY ("product_publication_id") REFERENCES "manufacturing"."public_products"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."public_products" ADD CONSTRAINT "public_products_category_id_public_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "manufacturing"."public_categories"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
CREATE UNIQUE INDEX "uq_platform_cms_pages_slug" ON "platform"."cms_pages" USING btree ("slug");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_distributor_apps_ref" ON "manufacturing"."distributor_applications" USING btree ("reference_number");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_distributor_apps_idempotency" ON "manufacturing"."distributor_applications" USING btree ("idempotency_key");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_distributor_apps_status_created" ON "manufacturing"."distributor_applications" USING btree ("status","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_public_categories_slug" ON "manufacturing"."public_categories" USING btree ("slug");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_public_enquiries_ref" ON "manufacturing"."public_enquiries" USING btree ("reference_number");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_public_enquiries_idempotency" ON "manufacturing"."public_enquiries" USING btree ("idempotency_key");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_public_enquiries_status_created" ON "manufacturing"."public_enquiries" USING btree ("status","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_public_products_slug" ON "manufacturing"."public_products" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_public_products_category_status" ON "manufacturing"."public_products" USING btree ("category_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_platform_site_settings_key" ON "platform"."site_settings" USING btree ("key");