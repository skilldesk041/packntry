CREATE TABLE "manufacturing"."damage_wastage_records" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"record_number" text NOT NULL,
	"inventory_item_id" uuid NOT NULL,
	"warehouse_id" uuid NOT NULL,
	"batch_id" uuid,
	"record_type" text NOT NULL,
	"quantity" numeric(18, 4) NOT NULL,
	"unit_cost" numeric(14, 4) DEFAULT '0' NOT NULL,
	"cost_impact" numeric(14, 2) DEFAULT '0' NOT NULL,
	"reason" text NOT NULL,
	"status" text DEFAULT 'recorded' NOT NULL,
	"created_by" uuid,
	"approved_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_manufacturing_damage_wastage_qty_pos" CHECK ("manufacturing"."damage_wastage_records"."quantity" > 0)
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."inventory_alerts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"inventory_item_id" uuid,
	"warehouse_id" uuid,
	"alert_type" text NOT NULL,
	"alert_key" text NOT NULL,
	"message" text NOT NULL,
	"suggested_reorder_qty" numeric(18, 4),
	"status" text DEFAULT 'open' NOT NULL,
	"resolved_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."inventory_balances" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"inventory_item_id" uuid NOT NULL,
	"warehouse_id" uuid NOT NULL,
	"location_id" uuid,
	"batch_id" uuid,
	"available_quantity" numeric(18, 4) DEFAULT '0' NOT NULL,
	"reserved_quantity" numeric(18, 4) DEFAULT '0' NOT NULL,
	"committed_quantity" numeric(18, 4) DEFAULT '0' NOT NULL,
	"quarantined_quantity" numeric(18, 4) DEFAULT '0' NOT NULL,
	"damaged_quantity" numeric(18, 4) DEFAULT '0' NOT NULL,
	"in_transit_quantity" numeric(18, 4) DEFAULT '0' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_manufacturing_inv_bal_avail_nonneg" CHECK ("manufacturing"."inventory_balances"."available_quantity" >= 0),
	CONSTRAINT "chk_manufacturing_inv_bal_res_nonneg" CHECK ("manufacturing"."inventory_balances"."reserved_quantity" >= 0),
	CONSTRAINT "chk_manufacturing_inv_bal_comm_nonneg" CHECK ("manufacturing"."inventory_balances"."committed_quantity" >= 0),
	CONSTRAINT "chk_manufacturing_inv_bal_quar_nonneg" CHECK ("manufacturing"."inventory_balances"."quarantined_quantity" >= 0),
	CONSTRAINT "chk_manufacturing_inv_bal_dmg_nonneg" CHECK ("manufacturing"."inventory_balances"."damaged_quantity" >= 0),
	CONSTRAINT "chk_manufacturing_inv_bal_transit_nonneg" CHECK ("manufacturing"."inventory_balances"."in_transit_quantity" >= 0)
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."inventory_batches" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"inventory_item_id" uuid NOT NULL,
	"warehouse_id" uuid NOT NULL,
	"location_id" uuid,
	"internal_batch_number" text NOT NULL,
	"supplier_batch_number" text,
	"supplier_id" uuid,
	"manufacturing_date" date,
	"receiving_date" date NOT NULL,
	"expiry_date" date,
	"original_quantity" numeric(18, 4) NOT NULL,
	"remaining_quantity" numeric(18, 4) NOT NULL,
	"unit_cost" numeric(14, 4) DEFAULT '0' NOT NULL,
	"quality_status" text DEFAULT 'available' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_manufacturing_inventory_batches_rem_nonneg" CHECK ("manufacturing"."inventory_batches"."remaining_quantity" >= 0)
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."inventory_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"variant_id" uuid,
	"sku" text NOT NULL,
	"base_unit_id" uuid NOT NULL,
	"purchase_unit_id" uuid,
	"selling_unit_id" uuid,
	"default_warehouse_id" uuid,
	"default_location_id" uuid,
	"min_stock_level" numeric(18, 4) DEFAULT '0' NOT NULL,
	"reorder_level" numeric(18, 4) DEFAULT '0' NOT NULL,
	"max_stock_level" numeric(18, 4),
	"batch_tracked" boolean DEFAULT false NOT NULL,
	"expiry_tracked" boolean DEFAULT false NOT NULL,
	"costing_method" text DEFAULT 'moving_weighted_average' NOT NULL,
	"average_unit_cost" numeric(14, 4) DEFAULT '0' NOT NULL,
	"last_purchase_cost" numeric(14, 4),
	"estimated_selling_price" numeric(14, 2),
	"allow_negative_stock" boolean DEFAULT false NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_manufacturing_inventory_items_avg_cost_nonneg" CHECK ("manufacturing"."inventory_items"."average_unit_cost" >= 0)
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."inventory_movements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"movement_reference" text NOT NULL,
	"inventory_item_id" uuid NOT NULL,
	"warehouse_id" uuid NOT NULL,
	"location_id" uuid,
	"batch_id" uuid,
	"movement_type" text NOT NULL,
	"quantity" numeric(18, 4) NOT NULL,
	"unit_id" uuid NOT NULL,
	"base_quantity" numeric(18, 4) NOT NULL,
	"previous_balance" numeric(18, 4) NOT NULL,
	"resulting_balance" numeric(18, 4) NOT NULL,
	"unit_cost" numeric(14, 4) DEFAULT '0' NOT NULL,
	"movement_value" numeric(14, 2) DEFAULT '0' NOT NULL,
	"source_module" text NOT NULL,
	"source_record_id" text,
	"reversed_movement_id" uuid,
	"reason" text,
	"notes" text,
	"idempotency_key" text,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."stock_adjustment_lines" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"stock_adjustment_id" uuid NOT NULL,
	"inventory_item_id" uuid NOT NULL,
	"batch_id" uuid,
	"expected_quantity" numeric(18, 4) NOT NULL,
	"counted_quantity" numeric(18, 4) NOT NULL,
	"variance_quantity" numeric(18, 4) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."stock_adjustments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"adjustment_number" text NOT NULL,
	"warehouse_id" uuid NOT NULL,
	"count_session_id" uuid,
	"reason" text NOT NULL,
	"notes" text,
	"status" text DEFAULT 'pending_approval' NOT NULL,
	"created_by" uuid,
	"approved_by" uuid,
	"approved_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."stock_count_lines" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"stock_count_session_id" uuid NOT NULL,
	"inventory_item_id" uuid NOT NULL,
	"expected_quantity" numeric(18, 4) NOT NULL,
	"counted_quantity" numeric(18, 4) NOT NULL,
	"variance_quantity" numeric(18, 4) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."stock_count_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"count_number" text NOT NULL,
	"warehouse_id" uuid NOT NULL,
	"count_date" date NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"notes" text,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."stock_reservations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"inventory_item_id" uuid NOT NULL,
	"warehouse_id" uuid NOT NULL,
	"batch_id" uuid,
	"source_module" text NOT NULL,
	"source_record_id" text NOT NULL,
	"quantity" numeric(18, 4) NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_manufacturing_stock_reservations_qty_pos" CHECK ("manufacturing"."stock_reservations"."quantity" > 0)
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."stock_transfer_lines" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"stock_transfer_id" uuid NOT NULL,
	"inventory_item_id" uuid NOT NULL,
	"batch_id" uuid,
	"requested_quantity" numeric(18, 4) NOT NULL,
	"dispatched_quantity" numeric(18, 4) DEFAULT '0' NOT NULL,
	"received_quantity" numeric(18, 4) DEFAULT '0' NOT NULL,
	"damaged_quantity" numeric(18, 4) DEFAULT '0' NOT NULL,
	CONSTRAINT "chk_manufacturing_stock_transfer_lines_qty_pos" CHECK ("manufacturing"."stock_transfer_lines"."requested_quantity" > 0)
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."stock_transfers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"transfer_number" text NOT NULL,
	"from_warehouse_id" uuid NOT NULL,
	"to_warehouse_id" uuid NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"notes" text,
	"created_by" uuid,
	"approved_by" uuid,
	"dispatched_by" uuid,
	"received_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_manufacturing_stock_transfers_diff_wh" CHECK ("manufacturing"."stock_transfers"."from_warehouse_id" <> "manufacturing"."stock_transfers"."to_warehouse_id")
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."storage_locations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"warehouse_id" uuid NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"zone" text,
	"rack" text,
	"shelf" text,
	"bin" text,
	"is_quarantine" boolean DEFAULT false NOT NULL,
	"is_damaged_zone" boolean DEFAULT false NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."unit_conversion_rules" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"inventory_item_id" uuid,
	"from_unit_id" uuid NOT NULL,
	"to_unit_id" uuid NOT NULL,
	"conversion_factor" numeric(18, 6) NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_manufacturing_unit_conv_factor_pos" CHECK ("manufacturing"."unit_conversion_rules"."conversion_factor" > 0)
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."warehouses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"warehouse_type" text NOT NULL,
	"address" text,
	"is_default" boolean DEFAULT false NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "manufacturing"."factory_profiles" ADD COLUMN "next_warehouse_seq" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "manufacturing"."factory_profiles" ADD COLUMN "next_batch_seq" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "manufacturing"."factory_profiles" ADD COLUMN "next_movement_seq" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "manufacturing"."factory_profiles" ADD COLUMN "next_transfer_seq" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "manufacturing"."factory_profiles" ADD COLUMN "next_adjustment_seq" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "manufacturing"."factory_profiles" ADD COLUMN "next_count_seq" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "manufacturing"."factory_profiles" ADD COLUMN "next_damage_seq" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "manufacturing"."damage_wastage_records" ADD CONSTRAINT "damage_wastage_records_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."damage_wastage_records" ADD CONSTRAINT "damage_wastage_records_inventory_item_id_inventory_items_id_fk" FOREIGN KEY ("inventory_item_id") REFERENCES "manufacturing"."inventory_items"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."damage_wastage_records" ADD CONSTRAINT "damage_wastage_records_warehouse_id_warehouses_id_fk" FOREIGN KEY ("warehouse_id") REFERENCES "manufacturing"."warehouses"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."damage_wastage_records" ADD CONSTRAINT "damage_wastage_records_batch_id_inventory_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "manufacturing"."inventory_batches"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."damage_wastage_records" ADD CONSTRAINT "damage_wastage_records_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."damage_wastage_records" ADD CONSTRAINT "damage_wastage_records_approved_by_users_id_fk" FOREIGN KEY ("approved_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."inventory_alerts" ADD CONSTRAINT "inventory_alerts_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."inventory_alerts" ADD CONSTRAINT "inventory_alerts_inventory_item_id_inventory_items_id_fk" FOREIGN KEY ("inventory_item_id") REFERENCES "manufacturing"."inventory_items"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."inventory_alerts" ADD CONSTRAINT "inventory_alerts_warehouse_id_warehouses_id_fk" FOREIGN KEY ("warehouse_id") REFERENCES "manufacturing"."warehouses"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."inventory_balances" ADD CONSTRAINT "inventory_balances_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."inventory_balances" ADD CONSTRAINT "inventory_balances_inventory_item_id_inventory_items_id_fk" FOREIGN KEY ("inventory_item_id") REFERENCES "manufacturing"."inventory_items"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."inventory_balances" ADD CONSTRAINT "inventory_balances_warehouse_id_warehouses_id_fk" FOREIGN KEY ("warehouse_id") REFERENCES "manufacturing"."warehouses"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."inventory_balances" ADD CONSTRAINT "inventory_balances_location_id_storage_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "manufacturing"."storage_locations"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."inventory_balances" ADD CONSTRAINT "inventory_balances_batch_id_inventory_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "manufacturing"."inventory_batches"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."inventory_batches" ADD CONSTRAINT "inventory_batches_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."inventory_batches" ADD CONSTRAINT "inventory_batches_inventory_item_id_inventory_items_id_fk" FOREIGN KEY ("inventory_item_id") REFERENCES "manufacturing"."inventory_items"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."inventory_batches" ADD CONSTRAINT "inventory_batches_warehouse_id_warehouses_id_fk" FOREIGN KEY ("warehouse_id") REFERENCES "manufacturing"."warehouses"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."inventory_batches" ADD CONSTRAINT "inventory_batches_location_id_storage_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "manufacturing"."storage_locations"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."inventory_batches" ADD CONSTRAINT "inventory_batches_supplier_id_suppliers_id_fk" FOREIGN KEY ("supplier_id") REFERENCES "manufacturing"."suppliers"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."inventory_items" ADD CONSTRAINT "inventory_items_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."inventory_items" ADD CONSTRAINT "inventory_items_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "manufacturing"."products"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."inventory_items" ADD CONSTRAINT "inventory_items_variant_id_product_variants_id_fk" FOREIGN KEY ("variant_id") REFERENCES "manufacturing"."product_variants"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."inventory_items" ADD CONSTRAINT "inventory_items_base_unit_id_measurement_units_id_fk" FOREIGN KEY ("base_unit_id") REFERENCES "manufacturing"."measurement_units"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."inventory_items" ADD CONSTRAINT "inventory_items_purchase_unit_id_measurement_units_id_fk" FOREIGN KEY ("purchase_unit_id") REFERENCES "manufacturing"."measurement_units"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."inventory_items" ADD CONSTRAINT "inventory_items_selling_unit_id_measurement_units_id_fk" FOREIGN KEY ("selling_unit_id") REFERENCES "manufacturing"."measurement_units"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."inventory_items" ADD CONSTRAINT "inventory_items_default_warehouse_id_warehouses_id_fk" FOREIGN KEY ("default_warehouse_id") REFERENCES "manufacturing"."warehouses"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."inventory_items" ADD CONSTRAINT "inventory_items_default_location_id_storage_locations_id_fk" FOREIGN KEY ("default_location_id") REFERENCES "manufacturing"."storage_locations"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."inventory_movements" ADD CONSTRAINT "inventory_movements_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."inventory_movements" ADD CONSTRAINT "inventory_movements_inventory_item_id_inventory_items_id_fk" FOREIGN KEY ("inventory_item_id") REFERENCES "manufacturing"."inventory_items"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."inventory_movements" ADD CONSTRAINT "inventory_movements_warehouse_id_warehouses_id_fk" FOREIGN KEY ("warehouse_id") REFERENCES "manufacturing"."warehouses"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."inventory_movements" ADD CONSTRAINT "inventory_movements_location_id_storage_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "manufacturing"."storage_locations"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."inventory_movements" ADD CONSTRAINT "inventory_movements_batch_id_inventory_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "manufacturing"."inventory_batches"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."inventory_movements" ADD CONSTRAINT "inventory_movements_unit_id_measurement_units_id_fk" FOREIGN KEY ("unit_id") REFERENCES "manufacturing"."measurement_units"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."inventory_movements" ADD CONSTRAINT "inventory_movements_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."stock_adjustment_lines" ADD CONSTRAINT "stock_adjustment_lines_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."stock_adjustment_lines" ADD CONSTRAINT "stock_adjustment_lines_stock_adjustment_id_stock_adjustments_id_fk" FOREIGN KEY ("stock_adjustment_id") REFERENCES "manufacturing"."stock_adjustments"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."stock_adjustment_lines" ADD CONSTRAINT "stock_adjustment_lines_inventory_item_id_inventory_items_id_fk" FOREIGN KEY ("inventory_item_id") REFERENCES "manufacturing"."inventory_items"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."stock_adjustment_lines" ADD CONSTRAINT "stock_adjustment_lines_batch_id_inventory_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "manufacturing"."inventory_batches"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."stock_adjustments" ADD CONSTRAINT "stock_adjustments_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."stock_adjustments" ADD CONSTRAINT "stock_adjustments_warehouse_id_warehouses_id_fk" FOREIGN KEY ("warehouse_id") REFERENCES "manufacturing"."warehouses"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."stock_adjustments" ADD CONSTRAINT "stock_adjustments_count_session_id_stock_count_sessions_id_fk" FOREIGN KEY ("count_session_id") REFERENCES "manufacturing"."stock_count_sessions"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."stock_adjustments" ADD CONSTRAINT "stock_adjustments_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."stock_adjustments" ADD CONSTRAINT "stock_adjustments_approved_by_users_id_fk" FOREIGN KEY ("approved_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."stock_count_lines" ADD CONSTRAINT "stock_count_lines_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."stock_count_lines" ADD CONSTRAINT "stock_count_lines_stock_count_session_id_stock_count_sessions_id_fk" FOREIGN KEY ("stock_count_session_id") REFERENCES "manufacturing"."stock_count_sessions"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."stock_count_lines" ADD CONSTRAINT "stock_count_lines_inventory_item_id_inventory_items_id_fk" FOREIGN KEY ("inventory_item_id") REFERENCES "manufacturing"."inventory_items"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."stock_count_sessions" ADD CONSTRAINT "stock_count_sessions_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."stock_count_sessions" ADD CONSTRAINT "stock_count_sessions_warehouse_id_warehouses_id_fk" FOREIGN KEY ("warehouse_id") REFERENCES "manufacturing"."warehouses"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."stock_count_sessions" ADD CONSTRAINT "stock_count_sessions_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."stock_reservations" ADD CONSTRAINT "stock_reservations_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."stock_reservations" ADD CONSTRAINT "stock_reservations_inventory_item_id_inventory_items_id_fk" FOREIGN KEY ("inventory_item_id") REFERENCES "manufacturing"."inventory_items"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."stock_reservations" ADD CONSTRAINT "stock_reservations_warehouse_id_warehouses_id_fk" FOREIGN KEY ("warehouse_id") REFERENCES "manufacturing"."warehouses"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."stock_reservations" ADD CONSTRAINT "stock_reservations_batch_id_inventory_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "manufacturing"."inventory_batches"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."stock_reservations" ADD CONSTRAINT "stock_reservations_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."stock_transfer_lines" ADD CONSTRAINT "stock_transfer_lines_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."stock_transfer_lines" ADD CONSTRAINT "stock_transfer_lines_stock_transfer_id_stock_transfers_id_fk" FOREIGN KEY ("stock_transfer_id") REFERENCES "manufacturing"."stock_transfers"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."stock_transfer_lines" ADD CONSTRAINT "stock_transfer_lines_inventory_item_id_inventory_items_id_fk" FOREIGN KEY ("inventory_item_id") REFERENCES "manufacturing"."inventory_items"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."stock_transfer_lines" ADD CONSTRAINT "stock_transfer_lines_batch_id_inventory_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "manufacturing"."inventory_batches"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."stock_transfers" ADD CONSTRAINT "stock_transfers_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."stock_transfers" ADD CONSTRAINT "stock_transfers_from_warehouse_id_warehouses_id_fk" FOREIGN KEY ("from_warehouse_id") REFERENCES "manufacturing"."warehouses"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."stock_transfers" ADD CONSTRAINT "stock_transfers_to_warehouse_id_warehouses_id_fk" FOREIGN KEY ("to_warehouse_id") REFERENCES "manufacturing"."warehouses"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."stock_transfers" ADD CONSTRAINT "stock_transfers_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."stock_transfers" ADD CONSTRAINT "stock_transfers_approved_by_users_id_fk" FOREIGN KEY ("approved_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."stock_transfers" ADD CONSTRAINT "stock_transfers_dispatched_by_users_id_fk" FOREIGN KEY ("dispatched_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."stock_transfers" ADD CONSTRAINT "stock_transfers_received_by_users_id_fk" FOREIGN KEY ("received_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."storage_locations" ADD CONSTRAINT "storage_locations_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."storage_locations" ADD CONSTRAINT "storage_locations_warehouse_id_warehouses_id_fk" FOREIGN KEY ("warehouse_id") REFERENCES "manufacturing"."warehouses"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."unit_conversion_rules" ADD CONSTRAINT "unit_conversion_rules_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."unit_conversion_rules" ADD CONSTRAINT "unit_conversion_rules_inventory_item_id_inventory_items_id_fk" FOREIGN KEY ("inventory_item_id") REFERENCES "manufacturing"."inventory_items"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."unit_conversion_rules" ADD CONSTRAINT "unit_conversion_rules_from_unit_id_measurement_units_id_fk" FOREIGN KEY ("from_unit_id") REFERENCES "manufacturing"."measurement_units"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."unit_conversion_rules" ADD CONSTRAINT "unit_conversion_rules_to_unit_id_measurement_units_id_fk" FOREIGN KEY ("to_unit_id") REFERENCES "manufacturing"."measurement_units"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."warehouses" ADD CONSTRAINT "warehouses_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."warehouses" ADD CONSTRAINT "warehouses_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_damage_wastage_org_num" ON "manufacturing"."damage_wastage_records" USING btree ("organization_id","record_number");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_inventory_alerts_open_key" ON "manufacturing"."inventory_alerts" USING btree ("organization_id","alert_key") WHERE "manufacturing"."inventory_alerts"."status" = 'open';--> statement-breakpoint
CREATE INDEX "idx_manufacturing_inventory_balances_org_item_wh" ON "manufacturing"."inventory_balances" USING btree ("organization_id","inventory_item_id","warehouse_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_inventory_batches_org_num" ON "manufacturing"."inventory_batches" USING btree ("organization_id","internal_batch_number");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_inventory_batches_item" ON "manufacturing"."inventory_batches" USING btree ("inventory_item_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_inventory_items_org_sku" ON "manufacturing"."inventory_items" USING btree ("organization_id","sku");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_inventory_items_org_product" ON "manufacturing"."inventory_items" USING btree ("organization_id","product_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_inventory_movements_org_ref" ON "manufacturing"."inventory_movements" USING btree ("organization_id","movement_reference");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_inventory_movements_org_idemp" ON "manufacturing"."inventory_movements" USING btree ("organization_id","idempotency_key");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_inventory_movements_org_item" ON "manufacturing"."inventory_movements" USING btree ("organization_id","inventory_item_id");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_inventory_movements_created" ON "manufacturing"."inventory_movements" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_stock_adjustment_lines_adj" ON "manufacturing"."stock_adjustment_lines" USING btree ("stock_adjustment_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_stock_adjustments_org_num" ON "manufacturing"."stock_adjustments" USING btree ("organization_id","adjustment_number");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_stock_count_lines_session" ON "manufacturing"."stock_count_lines" USING btree ("stock_count_session_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_stock_count_sessions_org_num" ON "manufacturing"."stock_count_sessions" USING btree ("organization_id","count_number");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_stock_reservations_org_item" ON "manufacturing"."stock_reservations" USING btree ("organization_id","inventory_item_id");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_stock_transfer_lines_transfer" ON "manufacturing"."stock_transfer_lines" USING btree ("stock_transfer_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_stock_transfers_org_num" ON "manufacturing"."stock_transfers" USING btree ("organization_id","transfer_number");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_storage_locations_wh_code" ON "manufacturing"."storage_locations" USING btree ("warehouse_id","code");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_warehouses_org_code" ON "manufacturing"."warehouses" USING btree ("organization_id","code");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_warehouses_org_status" ON "manufacturing"."warehouses" USING btree ("organization_id","status");