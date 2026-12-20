CREATE TABLE "manufacturing"."dispatch_handovers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"warehouse_id" uuid NOT NULL,
	"fulfillment_order_id" uuid NOT NULL,
	"manifest_id" uuid,
	"handover_number" text NOT NULL,
	"handover_staff_id" uuid NOT NULL,
	"carrier_or_receiver_name" text,
	"loading_verified" boolean DEFAULT true NOT NULL,
	"idempotency_key" text NOT NULL,
	"handed_over_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."dispatch_manifests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"warehouse_id" uuid NOT NULL,
	"manifest_number" text NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"total_packages" integer DEFAULT 0 NOT NULL,
	"total_weight_kg" numeric(14, 3) DEFAULT '0' NOT NULL,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."fulfillment_exceptions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"fulfillment_order_id" uuid NOT NULL,
	"exception_type" text NOT NULL,
	"reason" text NOT NULL,
	"reported_by" uuid,
	"resolution_status" text DEFAULT 'open' NOT NULL,
	"resolution_notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."fulfillment_inspections" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"fulfillment_order_id" uuid NOT NULL,
	"verifier_user_id" uuid NOT NULL,
	"decision" text NOT NULL,
	"checklist_results" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"discrepancy_notes" text,
	"verified_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."fulfillment_order_lines" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"fulfillment_order_id" uuid NOT NULL,
	"inventory_item_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"variant_id" uuid,
	"ordered_quantity" numeric(18, 4) NOT NULL,
	"allocated_quantity" numeric(18, 4) DEFAULT '0' NOT NULL,
	"picked_quantity" numeric(18, 4) DEFAULT '0' NOT NULL,
	"packed_quantity" numeric(18, 4) DEFAULT '0' NOT NULL,
	"handed_over_quantity" numeric(18, 4) DEFAULT '0' NOT NULL,
	"cancelled_quantity" numeric(18, 4) DEFAULT '0' NOT NULL,
	CONSTRAINT "chk_manufacturing_fulfillment_lines_ordered_pos" CHECK ("manufacturing"."fulfillment_order_lines"."ordered_quantity" > 0)
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."fulfillment_orders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"warehouse_id" uuid,
	"fulfillment_number" text NOT NULL,
	"source_order_id" uuid,
	"source_order_number" text NOT NULL,
	"parent_order_number" text,
	"order_type" text DEFAULT 'wholesale' NOT NULL,
	"customer_id" uuid,
	"customer_delivery_summary" text,
	"delivery_region" text,
	"payment_method" text DEFAULT 'prepaid' NOT NULL,
	"cod_amount" numeric(14, 2) DEFAULT '0' NOT NULL,
	"priority" text DEFAULT 'normal' NOT NULL,
	"status" text DEFAULT 'awaiting_allocation' NOT NULL,
	"allow_partial_fulfillment" boolean DEFAULT true NOT NULL,
	"allocated_at" timestamp with time zone,
	"picked_at" timestamp with time zone,
	"packed_at" timestamp with time zone,
	"verified_at" timestamp with time zone,
	"handed_over_at" timestamp with time zone,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."fulfillment_packages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"warehouse_id" uuid NOT NULL,
	"fulfillment_order_id" uuid NOT NULL,
	"package_code" text NOT NULL,
	"package_type" text DEFAULT 'carton' NOT NULL,
	"length_cm" numeric(10, 2),
	"width_cm" numeric(10, 2),
	"height_cm" numeric(10, 2),
	"actual_weight_kg" numeric(12, 3) DEFAULT '0' NOT NULL,
	"packed_by" uuid,
	"packed_at" timestamp with time zone DEFAULT now() NOT NULL,
	"verification_status" text DEFAULT 'pending' NOT NULL,
	"label_printed" boolean DEFAULT false NOT NULL,
	"notes" text
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."inbound_receipt_lines" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"inbound_receipt_id" uuid NOT NULL,
	"inventory_item_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"variant_id" uuid,
	"unit_id" uuid NOT NULL,
	"inventory_batch_id" uuid,
	"inventory_movement_id" uuid,
	"batch_number" text,
	"expected_quantity" numeric(18, 4) NOT NULL,
	"received_quantity" numeric(18, 4) DEFAULT '0' NOT NULL,
	"accepted_quantity" numeric(18, 4) DEFAULT '0' NOT NULL,
	"rejected_quantity" numeric(18, 4) DEFAULT '0' NOT NULL,
	"damaged_quantity" numeric(18, 4) DEFAULT '0' NOT NULL,
	CONSTRAINT "chk_manufacturing_inbound_lines_qty" CHECK ("manufacturing"."inbound_receipt_lines"."expected_quantity" > 0)
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."inbound_receipts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"warehouse_id" uuid NOT NULL,
	"receipt_number" text NOT NULL,
	"source_type" text NOT NULL,
	"source_document_id" uuid,
	"source_document_ref" text,
	"already_posted_upstream" boolean DEFAULT false NOT NULL,
	"receiving_date" text NOT NULL,
	"receiving_staff_id" uuid,
	"status" text DEFAULT 'expected' NOT NULL,
	"inspection_notes" text,
	"document_urls" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"idempotency_key" text NOT NULL,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."package_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"package_id" uuid NOT NULL,
	"fulfillment_line_id" uuid NOT NULL,
	"inventory_item_id" uuid NOT NULL,
	"inventory_batch_id" uuid,
	"packed_quantity" numeric(18, 4) NOT NULL,
	CONSTRAINT "chk_manufacturing_package_items_qty" CHECK ("manufacturing"."package_items"."packed_quantity" > 0)
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."packaging_consumption" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"fulfillment_order_id" uuid NOT NULL,
	"warehouse_id" uuid NOT NULL,
	"inventory_item_id" uuid NOT NULL,
	"inventory_movement_id" uuid,
	"quantity" numeric(18, 4) NOT NULL,
	"unit_cost" numeric(14, 2) DEFAULT '0' NOT NULL,
	"total_cost" numeric(14, 2) DEFAULT '0' NOT NULL,
	"idempotency_key" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."packing_tasks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"warehouse_id" uuid NOT NULL,
	"fulfillment_order_id" uuid NOT NULL,
	"task_number" text NOT NULL,
	"assigned_packer_id" uuid,
	"notes" text,
	"status" text DEFAULT 'pending' NOT NULL,
	"completed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."picking_task_lines" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"picking_task_id" uuid NOT NULL,
	"fulfillment_line_id" uuid NOT NULL,
	"inventory_item_id" uuid NOT NULL,
	"storage_location_id" uuid,
	"inventory_batch_id" uuid,
	"expected_sku" text NOT NULL,
	"required_quantity" numeric(18, 4) NOT NULL,
	"picked_quantity" numeric(18, 4) DEFAULT '0' NOT NULL,
	"discrepancy_reason" text,
	"picking_priority" integer DEFAULT 100 NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."picking_tasks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"warehouse_id" uuid NOT NULL,
	"fulfillment_order_id" uuid NOT NULL,
	"task_number" text NOT NULL,
	"picking_mode" text DEFAULT 'fifo' NOT NULL,
	"assigned_picker_id" uuid,
	"priority" integer DEFAULT 100 NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"started_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."putaway_tasks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"warehouse_id" uuid NOT NULL,
	"task_number" text NOT NULL,
	"inbound_receipt_line_id" uuid,
	"inventory_item_id" uuid NOT NULL,
	"inventory_batch_id" uuid,
	"from_location_id" uuid,
	"suggested_location_id" uuid,
	"target_location_id" uuid,
	"planned_quantity" numeric(18, 4) NOT NULL,
	"putaway_quantity" numeric(18, 4) DEFAULT '0' NOT NULL,
	"assigned_staff_id" uuid,
	"discrepancy_notes" text,
	"status" text DEFAULT 'pending' NOT NULL,
	"completed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."return_inspections" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"return_receipt_id" uuid NOT NULL,
	"inspector_user_id" uuid NOT NULL,
	"approved_restock_qty" numeric(18, 4) DEFAULT '0' NOT NULL,
	"quarantined_qty" numeric(18, 4) DEFAULT '0' NOT NULL,
	"damaged_qty" numeric(18, 4) DEFAULT '0' NOT NULL,
	"rejected_qty" numeric(18, 4) DEFAULT '0' NOT NULL,
	"restock_movement_id" uuid,
	"idempotency_key" text NOT NULL,
	"notes" text,
	"inspected_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."return_receipts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"warehouse_id" uuid NOT NULL,
	"return_number" text NOT NULL,
	"fulfillment_order_id" uuid,
	"package_id" uuid,
	"inventory_item_id" uuid NOT NULL,
	"inventory_batch_id" uuid,
	"returned_quantity" numeric(18, 4) NOT NULL,
	"return_reason" text NOT NULL,
	"condition_summary" text,
	"image_urls" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"status" text DEFAULT 'received' NOT NULL,
	"received_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."stock_allocations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"fulfillment_order_id" uuid NOT NULL,
	"fulfillment_line_id" uuid NOT NULL,
	"warehouse_id" uuid NOT NULL,
	"storage_location_id" uuid,
	"inventory_item_id" uuid NOT NULL,
	"inventory_batch_id" uuid,
	"reservation_id" uuid,
	"allocated_quantity" numeric(18, 4) NOT NULL,
	"is_manual_override" boolean DEFAULT false NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."warehouse_staff_assignments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"warehouse_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"employee_id" uuid,
	"staff_role" text NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "manufacturing"."factory_profiles" ADD COLUMN "next_inbound_seq" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "manufacturing"."factory_profiles" ADD COLUMN "next_putaway_seq" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "manufacturing"."factory_profiles" ADD COLUMN "next_fulfillment_seq" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "manufacturing"."factory_profiles" ADD COLUMN "next_pick_seq" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "manufacturing"."factory_profiles" ADD COLUMN "next_pack_seq" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "manufacturing"."factory_profiles" ADD COLUMN "next_package_seq" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "manufacturing"."factory_profiles" ADD COLUMN "next_manifest_seq" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "manufacturing"."factory_profiles" ADD COLUMN "next_handover_seq" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "manufacturing"."storage_locations" ADD COLUMN "parent_location_id" uuid;--> statement-breakpoint
ALTER TABLE "manufacturing"."storage_locations" ADD COLUMN "location_type" text DEFAULT 'bin' NOT NULL;--> statement-breakpoint
ALTER TABLE "manufacturing"."storage_locations" ADD COLUMN "barcode" text;--> statement-breakpoint
ALTER TABLE "manufacturing"."storage_locations" ADD COLUMN "storage_capacity" numeric(18, 4);--> statement-breakpoint
ALTER TABLE "manufacturing"."storage_locations" ADD COLUMN "current_occupancy" numeric(18, 4) DEFAULT '0' NOT NULL;--> statement-breakpoint
ALTER TABLE "manufacturing"."storage_locations" ADD COLUMN "supported_category_ids" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "manufacturing"."storage_locations" ADD COLUMN "storage_restrictions" text;--> statement-breakpoint
ALTER TABLE "manufacturing"."storage_locations" ADD COLUMN "picking_priority" integer DEFAULT 100 NOT NULL;--> statement-breakpoint
ALTER TABLE "manufacturing"."warehouses" ADD COLUMN "contact_name" text;--> statement-breakpoint
ALTER TABLE "manufacturing"."warehouses" ADD COLUMN "contact_phone" text;--> statement-breakpoint
ALTER TABLE "manufacturing"."warehouses" ADD COLUMN "contact_email" text;--> statement-breakpoint
ALTER TABLE "manufacturing"."warehouses" ADD COLUMN "manager_employee_id" uuid;--> statement-breakpoint
ALTER TABLE "manufacturing"."warehouses" ADD COLUMN "operating_hours" text;--> statement-breakpoint
ALTER TABLE "manufacturing"."warehouses" ADD COLUMN "storage_capacity" numeric(18, 4);--> statement-breakpoint
ALTER TABLE "manufacturing"."warehouses" ADD COLUMN "capacity_unit" text;--> statement-breakpoint
ALTER TABLE "manufacturing"."warehouses" ADD COLUMN "supported_inventory_types" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "manufacturing"."dispatch_handovers" ADD CONSTRAINT "dispatch_handovers_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."dispatch_handovers" ADD CONSTRAINT "dispatch_handovers_warehouse_id_warehouses_id_fk" FOREIGN KEY ("warehouse_id") REFERENCES "manufacturing"."warehouses"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."dispatch_handovers" ADD CONSTRAINT "dispatch_handovers_fulfillment_order_id_fulfillment_orders_id_fk" FOREIGN KEY ("fulfillment_order_id") REFERENCES "manufacturing"."fulfillment_orders"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."dispatch_handovers" ADD CONSTRAINT "dispatch_handovers_manifest_id_dispatch_manifests_id_fk" FOREIGN KEY ("manifest_id") REFERENCES "manufacturing"."dispatch_manifests"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."dispatch_handovers" ADD CONSTRAINT "dispatch_handovers_handover_staff_id_users_id_fk" FOREIGN KEY ("handover_staff_id") REFERENCES "platform"."users"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."dispatch_manifests" ADD CONSTRAINT "dispatch_manifests_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."dispatch_manifests" ADD CONSTRAINT "dispatch_manifests_warehouse_id_warehouses_id_fk" FOREIGN KEY ("warehouse_id") REFERENCES "manufacturing"."warehouses"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."dispatch_manifests" ADD CONSTRAINT "dispatch_manifests_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."fulfillment_exceptions" ADD CONSTRAINT "fulfillment_exceptions_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."fulfillment_exceptions" ADD CONSTRAINT "fulfillment_exceptions_fulfillment_order_id_fulfillment_orders_id_fk" FOREIGN KEY ("fulfillment_order_id") REFERENCES "manufacturing"."fulfillment_orders"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."fulfillment_exceptions" ADD CONSTRAINT "fulfillment_exceptions_reported_by_users_id_fk" FOREIGN KEY ("reported_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."fulfillment_inspections" ADD CONSTRAINT "fulfillment_inspections_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."fulfillment_inspections" ADD CONSTRAINT "fulfillment_inspections_fulfillment_order_id_fulfillment_orders_id_fk" FOREIGN KEY ("fulfillment_order_id") REFERENCES "manufacturing"."fulfillment_orders"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."fulfillment_inspections" ADD CONSTRAINT "fulfillment_inspections_verifier_user_id_users_id_fk" FOREIGN KEY ("verifier_user_id") REFERENCES "platform"."users"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."fulfillment_order_lines" ADD CONSTRAINT "fulfillment_order_lines_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."fulfillment_order_lines" ADD CONSTRAINT "fulfillment_order_lines_fulfillment_order_id_fulfillment_orders_id_fk" FOREIGN KEY ("fulfillment_order_id") REFERENCES "manufacturing"."fulfillment_orders"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."fulfillment_order_lines" ADD CONSTRAINT "fulfillment_order_lines_inventory_item_id_inventory_items_id_fk" FOREIGN KEY ("inventory_item_id") REFERENCES "manufacturing"."inventory_items"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."fulfillment_order_lines" ADD CONSTRAINT "fulfillment_order_lines_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "manufacturing"."products"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."fulfillment_order_lines" ADD CONSTRAINT "fulfillment_order_lines_variant_id_product_variants_id_fk" FOREIGN KEY ("variant_id") REFERENCES "manufacturing"."product_variants"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."fulfillment_orders" ADD CONSTRAINT "fulfillment_orders_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."fulfillment_orders" ADD CONSTRAINT "fulfillment_orders_warehouse_id_warehouses_id_fk" FOREIGN KEY ("warehouse_id") REFERENCES "manufacturing"."warehouses"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."fulfillment_orders" ADD CONSTRAINT "fulfillment_orders_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "manufacturing"."customers"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."fulfillment_orders" ADD CONSTRAINT "fulfillment_orders_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."fulfillment_packages" ADD CONSTRAINT "fulfillment_packages_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."fulfillment_packages" ADD CONSTRAINT "fulfillment_packages_warehouse_id_warehouses_id_fk" FOREIGN KEY ("warehouse_id") REFERENCES "manufacturing"."warehouses"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."fulfillment_packages" ADD CONSTRAINT "fulfillment_packages_fulfillment_order_id_fulfillment_orders_id_fk" FOREIGN KEY ("fulfillment_order_id") REFERENCES "manufacturing"."fulfillment_orders"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."fulfillment_packages" ADD CONSTRAINT "fulfillment_packages_packed_by_users_id_fk" FOREIGN KEY ("packed_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."inbound_receipt_lines" ADD CONSTRAINT "inbound_receipt_lines_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."inbound_receipt_lines" ADD CONSTRAINT "inbound_receipt_lines_inbound_receipt_id_inbound_receipts_id_fk" FOREIGN KEY ("inbound_receipt_id") REFERENCES "manufacturing"."inbound_receipts"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."inbound_receipt_lines" ADD CONSTRAINT "inbound_receipt_lines_inventory_item_id_inventory_items_id_fk" FOREIGN KEY ("inventory_item_id") REFERENCES "manufacturing"."inventory_items"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."inbound_receipt_lines" ADD CONSTRAINT "inbound_receipt_lines_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "manufacturing"."products"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."inbound_receipt_lines" ADD CONSTRAINT "inbound_receipt_lines_variant_id_product_variants_id_fk" FOREIGN KEY ("variant_id") REFERENCES "manufacturing"."product_variants"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."inbound_receipt_lines" ADD CONSTRAINT "inbound_receipt_lines_unit_id_measurement_units_id_fk" FOREIGN KEY ("unit_id") REFERENCES "manufacturing"."measurement_units"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."inbound_receipt_lines" ADD CONSTRAINT "inbound_receipt_lines_inventory_batch_id_inventory_batches_id_fk" FOREIGN KEY ("inventory_batch_id") REFERENCES "manufacturing"."inventory_batches"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."inbound_receipt_lines" ADD CONSTRAINT "inbound_receipt_lines_inventory_movement_id_inventory_movements_id_fk" FOREIGN KEY ("inventory_movement_id") REFERENCES "manufacturing"."inventory_movements"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."inbound_receipts" ADD CONSTRAINT "inbound_receipts_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."inbound_receipts" ADD CONSTRAINT "inbound_receipts_warehouse_id_warehouses_id_fk" FOREIGN KEY ("warehouse_id") REFERENCES "manufacturing"."warehouses"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."inbound_receipts" ADD CONSTRAINT "inbound_receipts_receiving_staff_id_users_id_fk" FOREIGN KEY ("receiving_staff_id") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."inbound_receipts" ADD CONSTRAINT "inbound_receipts_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."package_items" ADD CONSTRAINT "package_items_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."package_items" ADD CONSTRAINT "package_items_package_id_fulfillment_packages_id_fk" FOREIGN KEY ("package_id") REFERENCES "manufacturing"."fulfillment_packages"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."package_items" ADD CONSTRAINT "package_items_fulfillment_line_id_fulfillment_order_lines_id_fk" FOREIGN KEY ("fulfillment_line_id") REFERENCES "manufacturing"."fulfillment_order_lines"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."package_items" ADD CONSTRAINT "package_items_inventory_item_id_inventory_items_id_fk" FOREIGN KEY ("inventory_item_id") REFERENCES "manufacturing"."inventory_items"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."package_items" ADD CONSTRAINT "package_items_inventory_batch_id_inventory_batches_id_fk" FOREIGN KEY ("inventory_batch_id") REFERENCES "manufacturing"."inventory_batches"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."packaging_consumption" ADD CONSTRAINT "packaging_consumption_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."packaging_consumption" ADD CONSTRAINT "packaging_consumption_fulfillment_order_id_fulfillment_orders_id_fk" FOREIGN KEY ("fulfillment_order_id") REFERENCES "manufacturing"."fulfillment_orders"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."packaging_consumption" ADD CONSTRAINT "packaging_consumption_warehouse_id_warehouses_id_fk" FOREIGN KEY ("warehouse_id") REFERENCES "manufacturing"."warehouses"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."packaging_consumption" ADD CONSTRAINT "packaging_consumption_inventory_item_id_inventory_items_id_fk" FOREIGN KEY ("inventory_item_id") REFERENCES "manufacturing"."inventory_items"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."packaging_consumption" ADD CONSTRAINT "packaging_consumption_inventory_movement_id_inventory_movements_id_fk" FOREIGN KEY ("inventory_movement_id") REFERENCES "manufacturing"."inventory_movements"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."packing_tasks" ADD CONSTRAINT "packing_tasks_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."packing_tasks" ADD CONSTRAINT "packing_tasks_warehouse_id_warehouses_id_fk" FOREIGN KEY ("warehouse_id") REFERENCES "manufacturing"."warehouses"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."packing_tasks" ADD CONSTRAINT "packing_tasks_fulfillment_order_id_fulfillment_orders_id_fk" FOREIGN KEY ("fulfillment_order_id") REFERENCES "manufacturing"."fulfillment_orders"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."packing_tasks" ADD CONSTRAINT "packing_tasks_assigned_packer_id_users_id_fk" FOREIGN KEY ("assigned_packer_id") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."picking_task_lines" ADD CONSTRAINT "picking_task_lines_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."picking_task_lines" ADD CONSTRAINT "picking_task_lines_picking_task_id_picking_tasks_id_fk" FOREIGN KEY ("picking_task_id") REFERENCES "manufacturing"."picking_tasks"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."picking_task_lines" ADD CONSTRAINT "picking_task_lines_fulfillment_line_id_fulfillment_order_lines_id_fk" FOREIGN KEY ("fulfillment_line_id") REFERENCES "manufacturing"."fulfillment_order_lines"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."picking_task_lines" ADD CONSTRAINT "picking_task_lines_inventory_item_id_inventory_items_id_fk" FOREIGN KEY ("inventory_item_id") REFERENCES "manufacturing"."inventory_items"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."picking_task_lines" ADD CONSTRAINT "picking_task_lines_storage_location_id_storage_locations_id_fk" FOREIGN KEY ("storage_location_id") REFERENCES "manufacturing"."storage_locations"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."picking_task_lines" ADD CONSTRAINT "picking_task_lines_inventory_batch_id_inventory_batches_id_fk" FOREIGN KEY ("inventory_batch_id") REFERENCES "manufacturing"."inventory_batches"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."picking_tasks" ADD CONSTRAINT "picking_tasks_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."picking_tasks" ADD CONSTRAINT "picking_tasks_warehouse_id_warehouses_id_fk" FOREIGN KEY ("warehouse_id") REFERENCES "manufacturing"."warehouses"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."picking_tasks" ADD CONSTRAINT "picking_tasks_fulfillment_order_id_fulfillment_orders_id_fk" FOREIGN KEY ("fulfillment_order_id") REFERENCES "manufacturing"."fulfillment_orders"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."picking_tasks" ADD CONSTRAINT "picking_tasks_assigned_picker_id_users_id_fk" FOREIGN KEY ("assigned_picker_id") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."putaway_tasks" ADD CONSTRAINT "putaway_tasks_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."putaway_tasks" ADD CONSTRAINT "putaway_tasks_warehouse_id_warehouses_id_fk" FOREIGN KEY ("warehouse_id") REFERENCES "manufacturing"."warehouses"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."putaway_tasks" ADD CONSTRAINT "putaway_tasks_inbound_receipt_line_id_inbound_receipt_lines_id_fk" FOREIGN KEY ("inbound_receipt_line_id") REFERENCES "manufacturing"."inbound_receipt_lines"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."putaway_tasks" ADD CONSTRAINT "putaway_tasks_inventory_item_id_inventory_items_id_fk" FOREIGN KEY ("inventory_item_id") REFERENCES "manufacturing"."inventory_items"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."putaway_tasks" ADD CONSTRAINT "putaway_tasks_inventory_batch_id_inventory_batches_id_fk" FOREIGN KEY ("inventory_batch_id") REFERENCES "manufacturing"."inventory_batches"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."putaway_tasks" ADD CONSTRAINT "putaway_tasks_from_location_id_storage_locations_id_fk" FOREIGN KEY ("from_location_id") REFERENCES "manufacturing"."storage_locations"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."putaway_tasks" ADD CONSTRAINT "putaway_tasks_suggested_location_id_storage_locations_id_fk" FOREIGN KEY ("suggested_location_id") REFERENCES "manufacturing"."storage_locations"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."putaway_tasks" ADD CONSTRAINT "putaway_tasks_target_location_id_storage_locations_id_fk" FOREIGN KEY ("target_location_id") REFERENCES "manufacturing"."storage_locations"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."putaway_tasks" ADD CONSTRAINT "putaway_tasks_assigned_staff_id_users_id_fk" FOREIGN KEY ("assigned_staff_id") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."return_inspections" ADD CONSTRAINT "return_inspections_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."return_inspections" ADD CONSTRAINT "return_inspections_return_receipt_id_return_receipts_id_fk" FOREIGN KEY ("return_receipt_id") REFERENCES "manufacturing"."return_receipts"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."return_inspections" ADD CONSTRAINT "return_inspections_inspector_user_id_users_id_fk" FOREIGN KEY ("inspector_user_id") REFERENCES "platform"."users"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."return_inspections" ADD CONSTRAINT "return_inspections_restock_movement_id_inventory_movements_id_fk" FOREIGN KEY ("restock_movement_id") REFERENCES "manufacturing"."inventory_movements"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."return_receipts" ADD CONSTRAINT "return_receipts_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."return_receipts" ADD CONSTRAINT "return_receipts_warehouse_id_warehouses_id_fk" FOREIGN KEY ("warehouse_id") REFERENCES "manufacturing"."warehouses"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."return_receipts" ADD CONSTRAINT "return_receipts_fulfillment_order_id_fulfillment_orders_id_fk" FOREIGN KEY ("fulfillment_order_id") REFERENCES "manufacturing"."fulfillment_orders"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."return_receipts" ADD CONSTRAINT "return_receipts_package_id_fulfillment_packages_id_fk" FOREIGN KEY ("package_id") REFERENCES "manufacturing"."fulfillment_packages"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."return_receipts" ADD CONSTRAINT "return_receipts_inventory_item_id_inventory_items_id_fk" FOREIGN KEY ("inventory_item_id") REFERENCES "manufacturing"."inventory_items"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."return_receipts" ADD CONSTRAINT "return_receipts_inventory_batch_id_inventory_batches_id_fk" FOREIGN KEY ("inventory_batch_id") REFERENCES "manufacturing"."inventory_batches"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."return_receipts" ADD CONSTRAINT "return_receipts_received_by_users_id_fk" FOREIGN KEY ("received_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."stock_allocations" ADD CONSTRAINT "stock_allocations_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."stock_allocations" ADD CONSTRAINT "stock_allocations_fulfillment_order_id_fulfillment_orders_id_fk" FOREIGN KEY ("fulfillment_order_id") REFERENCES "manufacturing"."fulfillment_orders"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."stock_allocations" ADD CONSTRAINT "stock_allocations_fulfillment_line_id_fulfillment_order_lines_id_fk" FOREIGN KEY ("fulfillment_line_id") REFERENCES "manufacturing"."fulfillment_order_lines"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."stock_allocations" ADD CONSTRAINT "stock_allocations_warehouse_id_warehouses_id_fk" FOREIGN KEY ("warehouse_id") REFERENCES "manufacturing"."warehouses"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."stock_allocations" ADD CONSTRAINT "stock_allocations_storage_location_id_storage_locations_id_fk" FOREIGN KEY ("storage_location_id") REFERENCES "manufacturing"."storage_locations"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."stock_allocations" ADD CONSTRAINT "stock_allocations_inventory_item_id_inventory_items_id_fk" FOREIGN KEY ("inventory_item_id") REFERENCES "manufacturing"."inventory_items"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."stock_allocations" ADD CONSTRAINT "stock_allocations_inventory_batch_id_inventory_batches_id_fk" FOREIGN KEY ("inventory_batch_id") REFERENCES "manufacturing"."inventory_batches"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."stock_allocations" ADD CONSTRAINT "stock_allocations_reservation_id_stock_reservations_id_fk" FOREIGN KEY ("reservation_id") REFERENCES "manufacturing"."stock_reservations"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."warehouse_staff_assignments" ADD CONSTRAINT "warehouse_staff_assignments_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."warehouse_staff_assignments" ADD CONSTRAINT "warehouse_staff_assignments_warehouse_id_warehouses_id_fk" FOREIGN KEY ("warehouse_id") REFERENCES "manufacturing"."warehouses"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."warehouse_staff_assignments" ADD CONSTRAINT "warehouse_staff_assignments_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "platform"."users"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."warehouse_staff_assignments" ADD CONSTRAINT "warehouse_staff_assignments_employee_id_factory_employees_id_fk" FOREIGN KEY ("employee_id") REFERENCES "manufacturing"."factory_employees"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_handovers_org_num" ON "manufacturing"."dispatch_handovers" USING btree ("organization_id","handover_number");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_handovers_org_idemp" ON "manufacturing"."dispatch_handovers" USING btree ("organization_id","idempotency_key");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_dispatch_manifests_org_num" ON "manufacturing"."dispatch_manifests" USING btree ("organization_id","manifest_number");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_fulfillment_exceptions_order" ON "manufacturing"."fulfillment_exceptions" USING btree ("fulfillment_order_id");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_fulfillment_insp_order" ON "manufacturing"."fulfillment_inspections" USING btree ("fulfillment_order_id");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_fulfillment_lines_order" ON "manufacturing"."fulfillment_order_lines" USING btree ("fulfillment_order_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_fulfillment_org_num" ON "manufacturing"."fulfillment_orders" USING btree ("organization_id","fulfillment_number");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_fulfillment_org_status" ON "manufacturing"."fulfillment_orders" USING btree ("organization_id","status");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_fulfillment_source" ON "manufacturing"."fulfillment_orders" USING btree ("organization_id","source_order_number");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_packages_org_code" ON "manufacturing"."fulfillment_packages" USING btree ("organization_id","package_code");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_packages_fulfillment" ON "manufacturing"."fulfillment_packages" USING btree ("fulfillment_order_id");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_inbound_lines_receipt" ON "manufacturing"."inbound_receipt_lines" USING btree ("inbound_receipt_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_inbound_receipts_org_num" ON "manufacturing"."inbound_receipts" USING btree ("organization_id","receipt_number");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_inbound_receipts_org_idemp" ON "manufacturing"."inbound_receipts" USING btree ("organization_id","idempotency_key");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_inbound_receipts_wh_status" ON "manufacturing"."inbound_receipts" USING btree ("warehouse_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_pkg_cons_org_idemp" ON "manufacturing"."packaging_consumption" USING btree ("organization_id","idempotency_key");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_packing_tasks_org_num" ON "manufacturing"."packing_tasks" USING btree ("organization_id","task_number");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_picking_lines_task" ON "manufacturing"."picking_task_lines" USING btree ("picking_task_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_picking_tasks_org_num" ON "manufacturing"."picking_tasks" USING btree ("organization_id","task_number");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_picking_tasks_wh_status" ON "manufacturing"."picking_tasks" USING btree ("warehouse_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_putaway_tasks_org_num" ON "manufacturing"."putaway_tasks" USING btree ("organization_id","task_number");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_putaway_tasks_wh_status" ON "manufacturing"."putaway_tasks" USING btree ("warehouse_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_return_inspections_org_idemp" ON "manufacturing"."return_inspections" USING btree ("organization_id","idempotency_key");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_return_receipts_org_num" ON "manufacturing"."return_receipts" USING btree ("organization_id","return_number");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_stock_allocations_fulfillment" ON "manufacturing"."stock_allocations" USING btree ("fulfillment_order_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_wh_staff_assign" ON "manufacturing"."warehouse_staff_assignments" USING btree ("organization_id","warehouse_id","user_id");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_storage_locations_wh_parent" ON "manufacturing"."storage_locations" USING btree ("warehouse_id","parent_location_id");