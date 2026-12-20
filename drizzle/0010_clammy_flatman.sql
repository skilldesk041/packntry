CREATE TABLE "manufacturing"."bills_of_materials" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"bom_code" text NOT NULL,
	"bom_name" text NOT NULL,
	"product_id" uuid NOT NULL,
	"variant_id" uuid,
	"version" integer DEFAULT 1 NOT NULL,
	"output_quantity" numeric(18, 4) DEFAULT '1' NOT NULL,
	"output_unit_id" uuid NOT NULL,
	"expected_process_loss_percent" numeric(6, 3) DEFAULT '0' NOT NULL,
	"expected_wastage_percent" numeric(6, 3) DEFAULT '0' NOT NULL,
	"estimated_material_cost" numeric(14, 2) DEFAULT '0' NOT NULL,
	"estimated_labor_cost" numeric(14, 2) DEFAULT '0' NOT NULL,
	"estimated_machine_cost" numeric(14, 2) DEFAULT '0' NOT NULL,
	"estimated_overhead_cost" numeric(14, 2) DEFAULT '0' NOT NULL,
	"effective_date" date NOT NULL,
	"approval_status" text DEFAULT 'draft' NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"approved_by" uuid,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_manufacturing_boms_output_pos" CHECK ("manufacturing"."bills_of_materials"."output_quantity" > 0),
	CONSTRAINT "chk_manufacturing_boms_version_pos" CHECK ("manufacturing"."bills_of_materials"."version" >= 1)
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."bom_components" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"bom_id" uuid NOT NULL,
	"component_product_id" uuid NOT NULL,
	"component_variant_id" uuid,
	"inventory_item_id" uuid,
	"component_type" text NOT NULL,
	"quantity_per_output" numeric(18, 6) NOT NULL,
	"unit_id" uuid NOT NULL,
	"conversion_to_base" numeric(18, 6) DEFAULT '1' NOT NULL,
	"scrap_percent" numeric(6, 3) DEFAULT '0' NOT NULL,
	"notes" text,
	CONSTRAINT "chk_manufacturing_bom_comp_qty_pos" CHECK ("manufacturing"."bom_components"."quantity_per_output" > 0),
	CONSTRAINT "chk_manufacturing_bom_comp_conv_pos" CHECK ("manufacturing"."bom_components"."conversion_to_base" > 0)
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."finished_goods_receipts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"receipt_number" text NOT NULL,
	"manufacturing_order_id" uuid NOT NULL,
	"production_batch_id" uuid NOT NULL,
	"quality_inspection_id" uuid NOT NULL,
	"warehouse_id" uuid NOT NULL,
	"inventory_batch_id" uuid,
	"inventory_movement_id" uuid,
	"accepted_quantity" numeric(18, 4) NOT NULL,
	"actual_unit_cost" numeric(14, 4) DEFAULT '0' NOT NULL,
	"total_cost" numeric(14, 2) DEFAULT '0' NOT NULL,
	"idempotency_key" text NOT NULL,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."machine_downtime_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"machine_id" uuid NOT NULL,
	"manufacturing_order_id" uuid,
	"started_at" timestamp with time zone NOT NULL,
	"ended_at" timestamp with time zone,
	"duration_minutes" integer DEFAULT 0 NOT NULL,
	"reason" text NOT NULL,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."machine_maintenance_records" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"machine_id" uuid NOT NULL,
	"maintenance_type" text NOT NULL,
	"scheduled_date" date NOT NULL,
	"completed_date" date,
	"cost_amount" numeric(14, 2) DEFAULT '0' NOT NULL,
	"status" text DEFAULT 'scheduled' NOT NULL,
	"notes" text,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."manufacturing_cost_records" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"manufacturing_order_id" uuid NOT NULL,
	"production_batch_id" uuid,
	"raw_material_cost" numeric(14, 2) DEFAULT '0' NOT NULL,
	"packaging_cost" numeric(14, 2) DEFAULT '0' NOT NULL,
	"labor_cost" numeric(14, 2) DEFAULT '0' NOT NULL,
	"machine_cost" numeric(14, 2) DEFAULT '0' NOT NULL,
	"electricity_cost" numeric(14, 2) DEFAULT '0' NOT NULL,
	"overhead_cost" numeric(14, 2) DEFAULT '0' NOT NULL,
	"rework_cost" numeric(14, 2) DEFAULT '0' NOT NULL,
	"other_expense_cost" numeric(14, 2) DEFAULT '0' NOT NULL,
	"total_batch_cost" numeric(14, 2) DEFAULT '0' NOT NULL,
	"accepted_output_quantity" numeric(18, 4) DEFAULT '0' NOT NULL,
	"actual_cost_per_unit" numeric(14, 4) DEFAULT '0' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."manufacturing_order_materials" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"manufacturing_order_id" uuid NOT NULL,
	"inventory_item_id" uuid NOT NULL,
	"warehouse_id" uuid,
	"reservation_id" uuid,
	"required_quantity" numeric(18, 4) NOT NULL,
	"reserved_quantity" numeric(18, 4) DEFAULT '0' NOT NULL,
	"issued_quantity" numeric(18, 4) DEFAULT '0' NOT NULL,
	"consumed_quantity" numeric(18, 4) DEFAULT '0' NOT NULL,
	"returned_quantity" numeric(18, 4) DEFAULT '0' NOT NULL,
	"wasted_quantity" numeric(18, 4) DEFAULT '0' NOT NULL,
	"unit_cost" numeric(14, 4) DEFAULT '0' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."manufacturing_order_stages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"manufacturing_order_id" uuid NOT NULL,
	"stage_name" text NOT NULL,
	"sequence_order" integer DEFAULT 1 NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"completed_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."manufacturing_orders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"mo_number" text NOT NULL,
	"product_id" uuid NOT NULL,
	"variant_id" uuid,
	"bom_id" uuid NOT NULL,
	"bom_version" integer NOT NULL,
	"plan_id" uuid,
	"machine_id" uuid,
	"shift_id" uuid,
	"assigned_operator_id" uuid,
	"planned_quantity" numeric(18, 4) NOT NULL,
	"actual_produced_quantity" numeric(18, 4) DEFAULT '0' NOT NULL,
	"accepted_quantity" numeric(18, 4) DEFAULT '0' NOT NULL,
	"rejected_quantity" numeric(18, 4) DEFAULT '0' NOT NULL,
	"rework_quantity" numeric(18, 4) DEFAULT '0' NOT NULL,
	"priority" text DEFAULT 'normal' NOT NULL,
	"planned_start_date" date NOT NULL,
	"expected_completion_date" date NOT NULL,
	"actual_start_at" timestamp with time zone,
	"actual_completed_at" timestamp with time zone,
	"paused_duration_minutes" integer DEFAULT 0 NOT NULL,
	"source_sales_order_ref" text,
	"estimated_cost" numeric(14, 2) DEFAULT '0' NOT NULL,
	"actual_cost" numeric(14, 2) DEFAULT '0' NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"notes" text,
	"approved_by" uuid,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_manufacturing_orders_planned_pos" CHECK ("manufacturing"."manufacturing_orders"."planned_quantity" > 0)
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."manufacturing_wastage" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"wastage_number" text NOT NULL,
	"manufacturing_order_id" uuid NOT NULL,
	"production_batch_id" uuid,
	"inventory_item_id" uuid NOT NULL,
	"wastage_type" text NOT NULL,
	"quantity" numeric(18, 4) NOT NULL,
	"unit_id" uuid NOT NULL,
	"cost_impact" numeric(14, 2) DEFAULT '0' NOT NULL,
	"recoverable_value" numeric(14, 2) DEFAULT '0' NOT NULL,
	"reason" text NOT NULL,
	"approval_status" text DEFAULT 'pending' NOT NULL,
	"approved_by" uuid,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_manufacturing_wastage_qty_pos" CHECK ("manufacturing"."manufacturing_wastage"."quantity" > 0)
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."production_batches" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"batch_number" text NOT NULL,
	"manufacturing_order_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"variant_id" uuid,
	"machine_id" uuid,
	"operator_employee_id" uuid,
	"shift_id" uuid,
	"manufacturing_date" date NOT NULL,
	"raw_material_batch_refs" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"planned_quantity" numeric(18, 4) NOT NULL,
	"actual_output_quantity" numeric(18, 4) DEFAULT '0' NOT NULL,
	"accepted_quantity" numeric(18, 4) DEFAULT '0' NOT NULL,
	"rejected_quantity" numeric(18, 4) DEFAULT '0' NOT NULL,
	"rework_quantity" numeric(18, 4) DEFAULT '0' NOT NULL,
	"wastage_quantity" numeric(18, 4) DEFAULT '0' NOT NULL,
	"duration_minutes" integer DEFAULT 0 NOT NULL,
	"qc_status" text DEFAULT 'pending' NOT NULL,
	"warehouse_id" uuid,
	"production_cost" numeric(14, 2) DEFAULT '0' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."production_machines" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"machine_code" text NOT NULL,
	"name" text NOT NULL,
	"category" text NOT NULL,
	"manufacturer_model" text,
	"factory_location" text,
	"supported_processes" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"rated_capacity" numeric(14, 2) DEFAULT '0' NOT NULL,
	"capacity_unit" text DEFAULT 'units/hour' NOT NULL,
	"status" text DEFAULT 'available' NOT NULL,
	"assigned_operator_id" uuid,
	"operating_hours" numeric(12, 2) DEFAULT '0' NOT NULL,
	"next_maintenance_date" date,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."production_plans" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"plan_number" text NOT NULL,
	"plan_type" text NOT NULL,
	"planning_mode" text DEFAULT 'make_to_stock' NOT NULL,
	"product_id" uuid NOT NULL,
	"bom_id" uuid,
	"machine_id" uuid,
	"shift_id" uuid,
	"planned_quantity" numeric(18, 4) NOT NULL,
	"planned_start_date" date NOT NULL,
	"planned_end_date" date NOT NULL,
	"priority" text DEFAULT 'normal' NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"notes" text,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_manufacturing_plans_qty_pos" CHECK ("manufacturing"."production_plans"."planned_quantity" > 0)
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."production_shifts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"start_time" text NOT NULL,
	"end_time" text NOT NULL,
	"supervisor_employee_id" uuid,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."quality_inspection_templates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"name" text NOT NULL,
	"product_id" uuid,
	"criteria" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."quality_inspections" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"inspection_number" text NOT NULL,
	"manufacturing_order_id" uuid NOT NULL,
	"production_batch_id" uuid NOT NULL,
	"template_id" uuid,
	"inspected_quantity" numeric(18, 4) NOT NULL,
	"accepted_quantity" numeric(18, 4) NOT NULL,
	"rejected_quantity" numeric(18, 4) DEFAULT '0' NOT NULL,
	"rework_quantity" numeric(18, 4) DEFAULT '0' NOT NULL,
	"criteria_results" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"defect_categories" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"inspector_user_id" uuid,
	"inspection_date" date NOT NULL,
	"decision" text DEFAULT 'pending' NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_manufacturing_qc_reconcile" CHECK ("manufacturing"."quality_inspections"."accepted_quantity" + "manufacturing"."quality_inspections"."rejected_quantity" + "manufacturing"."quality_inspections"."rework_quantity" = "manufacturing"."quality_inspections"."inspected_quantity")
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."rework_records" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"rework_number" text NOT NULL,
	"manufacturing_order_id" uuid NOT NULL,
	"production_batch_id" uuid NOT NULL,
	"quality_inspection_id" uuid,
	"rework_quantity" numeric(18, 4) NOT NULL,
	"completed_accepted_quantity" numeric(18, 4) DEFAULT '0' NOT NULL,
	"completed_rejected_quantity" numeric(18, 4) DEFAULT '0' NOT NULL,
	"rework_cost" numeric(14, 2) DEFAULT '0' NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "manufacturing"."factory_profiles" ADD COLUMN "next_bom_seq" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "manufacturing"."factory_profiles" ADD COLUMN "next_plan_seq" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "manufacturing"."factory_profiles" ADD COLUMN "next_mo_seq" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "manufacturing"."factory_profiles" ADD COLUMN "next_prod_batch_seq" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "manufacturing"."factory_profiles" ADD COLUMN "next_inspection_seq" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "manufacturing"."factory_profiles" ADD COLUMN "next_wastage_seq" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "manufacturing"."factory_profiles" ADD COLUMN "next_fg_receipt_seq" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "manufacturing"."factory_profiles" ADD COLUMN "next_rework_seq" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "manufacturing"."bills_of_materials" ADD CONSTRAINT "bills_of_materials_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."bills_of_materials" ADD CONSTRAINT "bills_of_materials_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "manufacturing"."products"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."bills_of_materials" ADD CONSTRAINT "bills_of_materials_variant_id_product_variants_id_fk" FOREIGN KEY ("variant_id") REFERENCES "manufacturing"."product_variants"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."bills_of_materials" ADD CONSTRAINT "bills_of_materials_output_unit_id_measurement_units_id_fk" FOREIGN KEY ("output_unit_id") REFERENCES "manufacturing"."measurement_units"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."bills_of_materials" ADD CONSTRAINT "bills_of_materials_approved_by_users_id_fk" FOREIGN KEY ("approved_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."bills_of_materials" ADD CONSTRAINT "bills_of_materials_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."bom_components" ADD CONSTRAINT "bom_components_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."bom_components" ADD CONSTRAINT "bom_components_bom_id_bills_of_materials_id_fk" FOREIGN KEY ("bom_id") REFERENCES "manufacturing"."bills_of_materials"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."bom_components" ADD CONSTRAINT "bom_components_component_product_id_products_id_fk" FOREIGN KEY ("component_product_id") REFERENCES "manufacturing"."products"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."bom_components" ADD CONSTRAINT "bom_components_component_variant_id_product_variants_id_fk" FOREIGN KEY ("component_variant_id") REFERENCES "manufacturing"."product_variants"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."bom_components" ADD CONSTRAINT "bom_components_inventory_item_id_inventory_items_id_fk" FOREIGN KEY ("inventory_item_id") REFERENCES "manufacturing"."inventory_items"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."bom_components" ADD CONSTRAINT "bom_components_unit_id_measurement_units_id_fk" FOREIGN KEY ("unit_id") REFERENCES "manufacturing"."measurement_units"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."finished_goods_receipts" ADD CONSTRAINT "finished_goods_receipts_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."finished_goods_receipts" ADD CONSTRAINT "finished_goods_receipts_manufacturing_order_id_manufacturing_orders_id_fk" FOREIGN KEY ("manufacturing_order_id") REFERENCES "manufacturing"."manufacturing_orders"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."finished_goods_receipts" ADD CONSTRAINT "finished_goods_receipts_production_batch_id_production_batches_id_fk" FOREIGN KEY ("production_batch_id") REFERENCES "manufacturing"."production_batches"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."finished_goods_receipts" ADD CONSTRAINT "finished_goods_receipts_quality_inspection_id_quality_inspections_id_fk" FOREIGN KEY ("quality_inspection_id") REFERENCES "manufacturing"."quality_inspections"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."finished_goods_receipts" ADD CONSTRAINT "finished_goods_receipts_warehouse_id_warehouses_id_fk" FOREIGN KEY ("warehouse_id") REFERENCES "manufacturing"."warehouses"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."finished_goods_receipts" ADD CONSTRAINT "finished_goods_receipts_inventory_batch_id_inventory_batches_id_fk" FOREIGN KEY ("inventory_batch_id") REFERENCES "manufacturing"."inventory_batches"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."finished_goods_receipts" ADD CONSTRAINT "finished_goods_receipts_inventory_movement_id_inventory_movements_id_fk" FOREIGN KEY ("inventory_movement_id") REFERENCES "manufacturing"."inventory_movements"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."finished_goods_receipts" ADD CONSTRAINT "finished_goods_receipts_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."machine_downtime_logs" ADD CONSTRAINT "machine_downtime_logs_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."machine_downtime_logs" ADD CONSTRAINT "machine_downtime_logs_machine_id_production_machines_id_fk" FOREIGN KEY ("machine_id") REFERENCES "manufacturing"."production_machines"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."machine_downtime_logs" ADD CONSTRAINT "machine_downtime_logs_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."machine_maintenance_records" ADD CONSTRAINT "machine_maintenance_records_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."machine_maintenance_records" ADD CONSTRAINT "machine_maintenance_records_machine_id_production_machines_id_fk" FOREIGN KEY ("machine_id") REFERENCES "manufacturing"."production_machines"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."machine_maintenance_records" ADD CONSTRAINT "machine_maintenance_records_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."manufacturing_cost_records" ADD CONSTRAINT "manufacturing_cost_records_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."manufacturing_cost_records" ADD CONSTRAINT "manufacturing_cost_records_manufacturing_order_id_manufacturing_orders_id_fk" FOREIGN KEY ("manufacturing_order_id") REFERENCES "manufacturing"."manufacturing_orders"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."manufacturing_cost_records" ADD CONSTRAINT "manufacturing_cost_records_production_batch_id_production_batches_id_fk" FOREIGN KEY ("production_batch_id") REFERENCES "manufacturing"."production_batches"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."manufacturing_order_materials" ADD CONSTRAINT "manufacturing_order_materials_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."manufacturing_order_materials" ADD CONSTRAINT "manufacturing_order_materials_manufacturing_order_id_manufacturing_orders_id_fk" FOREIGN KEY ("manufacturing_order_id") REFERENCES "manufacturing"."manufacturing_orders"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."manufacturing_order_materials" ADD CONSTRAINT "manufacturing_order_materials_inventory_item_id_inventory_items_id_fk" FOREIGN KEY ("inventory_item_id") REFERENCES "manufacturing"."inventory_items"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."manufacturing_order_materials" ADD CONSTRAINT "manufacturing_order_materials_warehouse_id_warehouses_id_fk" FOREIGN KEY ("warehouse_id") REFERENCES "manufacturing"."warehouses"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."manufacturing_order_materials" ADD CONSTRAINT "manufacturing_order_materials_reservation_id_stock_reservations_id_fk" FOREIGN KEY ("reservation_id") REFERENCES "manufacturing"."stock_reservations"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."manufacturing_order_stages" ADD CONSTRAINT "manufacturing_order_stages_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."manufacturing_order_stages" ADD CONSTRAINT "manufacturing_order_stages_manufacturing_order_id_manufacturing_orders_id_fk" FOREIGN KEY ("manufacturing_order_id") REFERENCES "manufacturing"."manufacturing_orders"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."manufacturing_orders" ADD CONSTRAINT "manufacturing_orders_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."manufacturing_orders" ADD CONSTRAINT "manufacturing_orders_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "manufacturing"."products"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."manufacturing_orders" ADD CONSTRAINT "manufacturing_orders_variant_id_product_variants_id_fk" FOREIGN KEY ("variant_id") REFERENCES "manufacturing"."product_variants"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."manufacturing_orders" ADD CONSTRAINT "manufacturing_orders_bom_id_bills_of_materials_id_fk" FOREIGN KEY ("bom_id") REFERENCES "manufacturing"."bills_of_materials"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."manufacturing_orders" ADD CONSTRAINT "manufacturing_orders_plan_id_production_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES "manufacturing"."production_plans"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."manufacturing_orders" ADD CONSTRAINT "manufacturing_orders_machine_id_production_machines_id_fk" FOREIGN KEY ("machine_id") REFERENCES "manufacturing"."production_machines"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."manufacturing_orders" ADD CONSTRAINT "manufacturing_orders_shift_id_production_shifts_id_fk" FOREIGN KEY ("shift_id") REFERENCES "manufacturing"."production_shifts"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."manufacturing_orders" ADD CONSTRAINT "manufacturing_orders_assigned_operator_id_factory_employees_id_fk" FOREIGN KEY ("assigned_operator_id") REFERENCES "manufacturing"."factory_employees"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."manufacturing_orders" ADD CONSTRAINT "manufacturing_orders_approved_by_users_id_fk" FOREIGN KEY ("approved_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."manufacturing_orders" ADD CONSTRAINT "manufacturing_orders_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."manufacturing_wastage" ADD CONSTRAINT "manufacturing_wastage_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."manufacturing_wastage" ADD CONSTRAINT "manufacturing_wastage_manufacturing_order_id_manufacturing_orders_id_fk" FOREIGN KEY ("manufacturing_order_id") REFERENCES "manufacturing"."manufacturing_orders"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."manufacturing_wastage" ADD CONSTRAINT "manufacturing_wastage_production_batch_id_production_batches_id_fk" FOREIGN KEY ("production_batch_id") REFERENCES "manufacturing"."production_batches"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."manufacturing_wastage" ADD CONSTRAINT "manufacturing_wastage_inventory_item_id_inventory_items_id_fk" FOREIGN KEY ("inventory_item_id") REFERENCES "manufacturing"."inventory_items"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."manufacturing_wastage" ADD CONSTRAINT "manufacturing_wastage_unit_id_measurement_units_id_fk" FOREIGN KEY ("unit_id") REFERENCES "manufacturing"."measurement_units"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."manufacturing_wastage" ADD CONSTRAINT "manufacturing_wastage_approved_by_users_id_fk" FOREIGN KEY ("approved_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."manufacturing_wastage" ADD CONSTRAINT "manufacturing_wastage_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."production_batches" ADD CONSTRAINT "production_batches_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."production_batches" ADD CONSTRAINT "production_batches_manufacturing_order_id_manufacturing_orders_id_fk" FOREIGN KEY ("manufacturing_order_id") REFERENCES "manufacturing"."manufacturing_orders"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."production_batches" ADD CONSTRAINT "production_batches_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "manufacturing"."products"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."production_batches" ADD CONSTRAINT "production_batches_variant_id_product_variants_id_fk" FOREIGN KEY ("variant_id") REFERENCES "manufacturing"."product_variants"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."production_batches" ADD CONSTRAINT "production_batches_machine_id_production_machines_id_fk" FOREIGN KEY ("machine_id") REFERENCES "manufacturing"."production_machines"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."production_batches" ADD CONSTRAINT "production_batches_operator_employee_id_factory_employees_id_fk" FOREIGN KEY ("operator_employee_id") REFERENCES "manufacturing"."factory_employees"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."production_batches" ADD CONSTRAINT "production_batches_shift_id_production_shifts_id_fk" FOREIGN KEY ("shift_id") REFERENCES "manufacturing"."production_shifts"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."production_batches" ADD CONSTRAINT "production_batches_warehouse_id_warehouses_id_fk" FOREIGN KEY ("warehouse_id") REFERENCES "manufacturing"."warehouses"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."production_machines" ADD CONSTRAINT "production_machines_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."production_machines" ADD CONSTRAINT "production_machines_assigned_operator_id_factory_employees_id_fk" FOREIGN KEY ("assigned_operator_id") REFERENCES "manufacturing"."factory_employees"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."production_plans" ADD CONSTRAINT "production_plans_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."production_plans" ADD CONSTRAINT "production_plans_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "manufacturing"."products"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."production_plans" ADD CONSTRAINT "production_plans_bom_id_bills_of_materials_id_fk" FOREIGN KEY ("bom_id") REFERENCES "manufacturing"."bills_of_materials"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."production_plans" ADD CONSTRAINT "production_plans_machine_id_production_machines_id_fk" FOREIGN KEY ("machine_id") REFERENCES "manufacturing"."production_machines"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."production_plans" ADD CONSTRAINT "production_plans_shift_id_production_shifts_id_fk" FOREIGN KEY ("shift_id") REFERENCES "manufacturing"."production_shifts"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."production_plans" ADD CONSTRAINT "production_plans_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."production_shifts" ADD CONSTRAINT "production_shifts_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."production_shifts" ADD CONSTRAINT "production_shifts_supervisor_employee_id_factory_employees_id_fk" FOREIGN KEY ("supervisor_employee_id") REFERENCES "manufacturing"."factory_employees"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."quality_inspection_templates" ADD CONSTRAINT "quality_inspection_templates_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."quality_inspection_templates" ADD CONSTRAINT "quality_inspection_templates_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "manufacturing"."products"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."quality_inspections" ADD CONSTRAINT "quality_inspections_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."quality_inspections" ADD CONSTRAINT "quality_inspections_manufacturing_order_id_manufacturing_orders_id_fk" FOREIGN KEY ("manufacturing_order_id") REFERENCES "manufacturing"."manufacturing_orders"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."quality_inspections" ADD CONSTRAINT "quality_inspections_production_batch_id_production_batches_id_fk" FOREIGN KEY ("production_batch_id") REFERENCES "manufacturing"."production_batches"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."quality_inspections" ADD CONSTRAINT "quality_inspections_template_id_quality_inspection_templates_id_fk" FOREIGN KEY ("template_id") REFERENCES "manufacturing"."quality_inspection_templates"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."quality_inspections" ADD CONSTRAINT "quality_inspections_inspector_user_id_users_id_fk" FOREIGN KEY ("inspector_user_id") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."rework_records" ADD CONSTRAINT "rework_records_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."rework_records" ADD CONSTRAINT "rework_records_manufacturing_order_id_manufacturing_orders_id_fk" FOREIGN KEY ("manufacturing_order_id") REFERENCES "manufacturing"."manufacturing_orders"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."rework_records" ADD CONSTRAINT "rework_records_production_batch_id_production_batches_id_fk" FOREIGN KEY ("production_batch_id") REFERENCES "manufacturing"."production_batches"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."rework_records" ADD CONSTRAINT "rework_records_quality_inspection_id_quality_inspections_id_fk" FOREIGN KEY ("quality_inspection_id") REFERENCES "manufacturing"."quality_inspections"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_boms_org_code_ver" ON "manufacturing"."bills_of_materials" USING btree ("organization_id","bom_code","version");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_boms_org_product" ON "manufacturing"."bills_of_materials" USING btree ("organization_id","product_id");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_bom_components_bom" ON "manufacturing"."bom_components" USING btree ("bom_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_fg_receipts_org_num" ON "manufacturing"."finished_goods_receipts" USING btree ("organization_id","receipt_number");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_fg_receipts_org_idemp" ON "manufacturing"."finished_goods_receipts" USING btree ("organization_id","idempotency_key");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_downtime_machine" ON "manufacturing"."machine_downtime_logs" USING btree ("machine_id");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_machine_maint_machine" ON "manufacturing"."machine_maintenance_records" USING btree ("machine_id");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_cost_records_mo" ON "manufacturing"."manufacturing_cost_records" USING btree ("manufacturing_order_id");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_mo_materials_mo" ON "manufacturing"."manufacturing_order_materials" USING btree ("manufacturing_order_id");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_mo_stages_mo" ON "manufacturing"."manufacturing_order_stages" USING btree ("manufacturing_order_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_orders_org_num" ON "manufacturing"."manufacturing_orders" USING btree ("organization_id","mo_number");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_orders_org_status" ON "manufacturing"."manufacturing_orders" USING btree ("organization_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_wastage_org_num" ON "manufacturing"."manufacturing_wastage" USING btree ("organization_id","wastage_number");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_prod_batches_org_num" ON "manufacturing"."production_batches" USING btree ("organization_id","batch_number");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_prod_batches_mo" ON "manufacturing"."production_batches" USING btree ("manufacturing_order_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_machines_org_code" ON "manufacturing"."production_machines" USING btree ("organization_id","machine_code");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_plans_org_num" ON "manufacturing"."production_plans" USING btree ("organization_id","plan_number");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_shifts_org_code" ON "manufacturing"."production_shifts" USING btree ("organization_id","code");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_qc_org_num" ON "manufacturing"."quality_inspections" USING btree ("organization_id","inspection_number");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_rework_org_num" ON "manufacturing"."rework_records" USING btree ("organization_id","rework_number");