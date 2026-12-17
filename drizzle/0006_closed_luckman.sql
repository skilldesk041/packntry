CREATE TABLE "manufacturing"."measurement_units" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"dimension" text NOT NULL,
	"base_unit_code" text,
	"conversion_factor_to_base" numeric(18, 6) DEFAULT '1' NOT NULL,
	"allow_fractional" boolean DEFAULT false NOT NULL,
	"decimal_places" integer DEFAULT 0 NOT NULL,
	"is_system" boolean DEFAULT false NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_manufacturing_measurement_units_dimension" CHECK ("manufacturing"."measurement_units"."dimension" IN ('count', 'weight', 'length', 'area', 'volume')),
	CONSTRAINT "chk_manufacturing_measurement_units_factor_pos" CHECK ("manufacturing"."measurement_units"."conversion_factor_to_base" > 0)
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."product_attributes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"data_type" text NOT NULL,
	"allowed_values" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"unit_symbol" text,
	"is_required" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."product_categories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"parent_id" uuid,
	"description" text,
	"display_order" integer DEFAULT 0 NOT NULL,
	"is_public_eligible" boolean DEFAULT false NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_manufacturing_product_categories_status" CHECK ("manufacturing"."product_categories"."status" IN ('active', 'inactive', 'archived')),
	CONSTRAINT "chk_manufacturing_product_categories_no_self_parent" CHECK ("manufacturing"."product_categories"."parent_id" IS NULL OR "manufacturing"."product_categories"."parent_id" <> "manufacturing"."product_categories"."id")
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."product_packaging" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"variant_id" uuid NOT NULL,
	"unit_name" text NOT NULL,
	"conversion_to_base" numeric(18, 6) NOT NULL,
	"barcode" text,
	"purchasable" boolean DEFAULT true NOT NULL,
	"sellable" boolean DEFAULT true NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_manufacturing_product_packaging_pos" CHECK ("manufacturing"."product_packaging"."conversion_to_base" > 0)
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."product_price_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"variant_id" uuid NOT NULL,
	"price_type" text NOT NULL,
	"previous_value" numeric(14, 2),
	"new_value" numeric(14, 2) NOT NULL,
	"currency" text DEFAULT 'INR' NOT NULL,
	"changed_by" uuid,
	"reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."product_variants" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"sku" text NOT NULL,
	"barcode" text,
	"barcode_source" text,
	"variant_name" text NOT NULL,
	"attributes" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"reference_purchase_cost" numeric(14, 4),
	"reference_manufacturing_cost" numeric(14, 4),
	"retail_price" numeric(14, 2),
	"wholesale_price" numeric(14, 2),
	"min_selling_price" numeric(14, 2),
	"tax_inclusive" boolean DEFAULT false NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."products" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"product_code" text NOT NULL,
	"name" text NOT NULL,
	"product_type" text NOT NULL,
	"category_id" uuid,
	"base_unit_id" uuid NOT NULL,
	"tax_id" uuid,
	"hsn_sac_code" text,
	"brand" text,
	"description" text,
	"purchasable" boolean DEFAULT false NOT NULL,
	"sellable" boolean DEFAULT false NOT NULL,
	"manufacturable" boolean DEFAULT false NOT NULL,
	"inventory_tracked" boolean DEFAULT true NOT NULL,
	"batch_tracked" boolean DEFAULT false NOT NULL,
	"expiry_tracked" boolean DEFAULT false NOT NULL,
	"public_catalogue_eligible" boolean DEFAULT false NOT NULL,
	"reorder_level" numeric(18, 4),
	"min_stock_level" numeric(18, 4),
	"max_stock_level" numeric(18, 4),
	"quantity_precision" integer DEFAULT 0 NOT NULL,
	"public_publication_id" uuid,
	"status" text DEFAULT 'draft' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_manufacturing_products_status" CHECK ("manufacturing"."products"."status" IN ('draft', 'active', 'inactive', 'discontinued', 'archived'))
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."tax_masters" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"tax_type" text NOT NULL,
	"rate_percent" numeric(6, 3) NOT NULL,
	"hsn_sac_code" text,
	"effective_from" date,
	"effective_to" date,
	"status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_manufacturing_tax_masters_rate" CHECK ("manufacturing"."tax_masters"."rate_percent" >= 0),
	CONSTRAINT "chk_manufacturing_tax_masters_status" CHECK ("manufacturing"."tax_masters"."status" IN ('active', 'inactive', 'archived'))
);
--> statement-breakpoint
ALTER TABLE "manufacturing"."factory_profiles" ADD COLUMN "next_sku_seq" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "manufacturing"."measurement_units" ADD CONSTRAINT "measurement_units_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."product_attributes" ADD CONSTRAINT "product_attributes_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."product_categories" ADD CONSTRAINT "product_categories_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."product_packaging" ADD CONSTRAINT "product_packaging_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."product_packaging" ADD CONSTRAINT "product_packaging_variant_id_product_variants_id_fk" FOREIGN KEY ("variant_id") REFERENCES "manufacturing"."product_variants"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."product_price_history" ADD CONSTRAINT "product_price_history_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."product_price_history" ADD CONSTRAINT "product_price_history_variant_id_product_variants_id_fk" FOREIGN KEY ("variant_id") REFERENCES "manufacturing"."product_variants"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."product_price_history" ADD CONSTRAINT "product_price_history_changed_by_users_id_fk" FOREIGN KEY ("changed_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."product_variants" ADD CONSTRAINT "product_variants_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."product_variants" ADD CONSTRAINT "product_variants_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "manufacturing"."products"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."products" ADD CONSTRAINT "products_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."products" ADD CONSTRAINT "products_category_id_product_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "manufacturing"."product_categories"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."products" ADD CONSTRAINT "products_base_unit_id_measurement_units_id_fk" FOREIGN KEY ("base_unit_id") REFERENCES "manufacturing"."measurement_units"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."products" ADD CONSTRAINT "products_tax_id_tax_masters_id_fk" FOREIGN KEY ("tax_id") REFERENCES "manufacturing"."tax_masters"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."products" ADD CONSTRAINT "products_public_publication_id_public_products_id_fk" FOREIGN KEY ("public_publication_id") REFERENCES "manufacturing"."public_products"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."tax_masters" ADD CONSTRAINT "tax_masters_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_measurement_units_org_code" ON "manufacturing"."measurement_units" USING btree ("organization_id","code");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_product_attributes_org_code" ON "manufacturing"."product_attributes" USING btree ("organization_id","code");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_product_categories_org_code" ON "manufacturing"."product_categories" USING btree ("organization_id","code");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_product_packaging_variant_unit" ON "manufacturing"."product_packaging" USING btree ("variant_id","unit_name");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_product_price_history_variant" ON "manufacturing"."product_price_history" USING btree ("variant_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_product_variants_org_sku" ON "manufacturing"."product_variants" USING btree ("organization_id","sku");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_product_variants_org_barcode" ON "manufacturing"."product_variants" USING btree ("organization_id","barcode");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_product_variants_product" ON "manufacturing"."product_variants" USING btree ("product_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_products_org_code" ON "manufacturing"."products" USING btree ("organization_id","product_code");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_products_org_status" ON "manufacturing"."products" USING btree ("organization_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_tax_masters_org_code" ON "manufacturing"."tax_masters" USING btree ("organization_id","code");