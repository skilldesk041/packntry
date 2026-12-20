CREATE TABLE "manufacturing"."cod_collections" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"shipment_id" uuid NOT NULL,
	"partner_id" uuid,
	"collection_number" text NOT NULL,
	"expected_amount" numeric(14, 2) NOT NULL,
	"collected_amount" numeric(14, 2) NOT NULL,
	"discrepancy_amount" numeric(14, 2) DEFAULT '0' NOT NULL,
	"collection_method" text DEFAULT 'cash' NOT NULL,
	"settlement_status" text DEFAULT 'pending_settlement' NOT NULL,
	"idempotency_key" text NOT NULL,
	"collected_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_manufacturing_cod_collected_nonneg" CHECK ("manufacturing"."cod_collections"."collected_amount" >= 0)
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."cod_reconciliations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"cod_collection_id" uuid NOT NULL,
	"reconciled_amount" numeric(14, 2) NOT NULL,
	"reconciled_by" uuid NOT NULL,
	"notes" text,
	"reconciled_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."delivery_assignments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"shipment_id" uuid NOT NULL,
	"partner_id" uuid NOT NULL,
	"vehicle_id" uuid,
	"status" text DEFAULT 'assigned' NOT NULL,
	"assigned_by" uuid,
	"assigned_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."delivery_attempts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"shipment_id" uuid NOT NULL,
	"partner_id" uuid,
	"attempt_number" integer NOT NULL,
	"outcome" text NOT NULL,
	"failure_reason" text,
	"notes" text,
	"next_scheduled_date" text,
	"attempted_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."delivery_partners" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"user_id" uuid,
	"employee_id" uuid,
	"partner_code" text NOT NULL,
	"name" text NOT NULL,
	"contact_phone" text NOT NULL,
	"partner_type" text DEFAULT 'manufacturer_team' NOT NULL,
	"supported_pin_codes" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"cod_eligible" boolean DEFAULT true NOT NULL,
	"is_available" boolean DEFAULT true NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."delivery_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"warehouse_id" uuid NOT NULL,
	"partner_id" uuid NOT NULL,
	"vehicle_id" uuid,
	"run_number" text NOT NULL,
	"planned_date" text NOT NULL,
	"status" text DEFAULT 'planned' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."delivery_stops" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"run_id" uuid NOT NULL,
	"shipment_id" uuid NOT NULL,
	"stop_sequence" integer NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."delivery_vehicles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"registration_ref" text NOT NULL,
	"vehicle_type" text DEFAULT 'delivery_van' NOT NULL,
	"max_load_kg" numeric(12, 3) NOT NULL,
	"assigned_driver_id" uuid,
	"is_available" boolean DEFAULT true NOT NULL,
	"operating_status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."delivery_verifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"shipment_id" uuid NOT NULL,
	"otp_hash" text NOT NULL,
	"otp_salt" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"attempts_used" integer DEFAULT 0 NOT NULL,
	"max_attempts" integer DEFAULT 5 NOT NULL,
	"resend_count" integer DEFAULT 0 NOT NULL,
	"is_used" boolean DEFAULT false NOT NULL,
	"verified_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."proof_of_delivery" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"shipment_id" uuid NOT NULL,
	"recipient_name" text NOT NULL,
	"verification_method" text DEFAULT 'otp' NOT NULL,
	"signature_ref" text,
	"photo_url" text,
	"notes" text,
	"idempotency_key" text NOT NULL,
	"delivered_by_user_id" uuid,
	"captured_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."rto_shipments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"original_shipment_id" uuid NOT NULL,
	"destination_warehouse_id" uuid NOT NULL,
	"return_receipt_id" uuid,
	"rto_number" text NOT NULL,
	"rto_reason" text NOT NULL,
	"return_shipping_cost" numeric(14, 2) DEFAULT '0' NOT NULL,
	"status" text DEFAULT 'rto_requested' NOT NULL,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."service_areas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"warehouse_id" uuid,
	"zone_id" uuid,
	"country" text DEFAULT 'India' NOT NULL,
	"state" text NOT NULL,
	"district" text,
	"city" text NOT NULL,
	"pin_code" text NOT NULL,
	"estimated_days" integer DEFAULT 3 NOT NULL,
	"min_order_value" numeric(14, 2) DEFAULT '0' NOT NULL,
	"max_weight_kg" numeric(12, 3),
	"cod_available" boolean DEFAULT true NOT NULL,
	"is_remote_area" boolean DEFAULT false NOT NULL,
	"remote_surcharge" numeric(12, 2) DEFAULT '0' NOT NULL,
	"is_serviceable" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."shipment_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"shipment_id" uuid NOT NULL,
	"previous_status" text,
	"new_status" text NOT NULL,
	"actor_user_id" uuid,
	"source" text DEFAULT 'internal' NOT NULL,
	"reason" text,
	"event_timestamp" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."shipment_exceptions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"shipment_id" uuid NOT NULL,
	"exception_type" text NOT NULL,
	"reason" text NOT NULL,
	"reported_by" uuid,
	"resolution_status" text DEFAULT 'open' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."shipment_packages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"shipment_id" uuid NOT NULL,
	"package_id" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."shipments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"warehouse_id" uuid NOT NULL,
	"fulfillment_order_id" uuid NOT NULL,
	"provider_id" uuid,
	"assigned_partner_id" uuid,
	"assigned_vehicle_id" uuid,
	"shipment_number" text NOT NULL,
	"tracking_number" text NOT NULL,
	"tracking_token" text NOT NULL,
	"external_tracking_number" text,
	"source_order_number" text NOT NULL,
	"recipient_name" text NOT NULL,
	"recipient_phone" text NOT NULL,
	"destination_address" text NOT NULL,
	"destination_pin_code" text NOT NULL,
	"delivery_instructions" text,
	"package_count" integer DEFAULT 1 NOT NULL,
	"actual_weight_kg" numeric(12, 3) DEFAULT '0' NOT NULL,
	"volumetric_weight_kg" numeric(12, 3) DEFAULT '0' NOT NULL,
	"chargeable_weight_kg" numeric(12, 3) DEFAULT '0' NOT NULL,
	"customer_shipping_charge" numeric(14, 2) DEFAULT '0' NOT NULL,
	"actual_delivery_cost" numeric(14, 2) DEFAULT '0' NOT NULL,
	"payment_method" text DEFAULT 'prepaid' NOT NULL,
	"cod_amount" numeric(14, 2) DEFAULT '0' NOT NULL,
	"estimated_delivery_date" text,
	"max_delivery_attempts" integer DEFAULT 3 NOT NULL,
	"attempt_count" integer DEFAULT 0 NOT NULL,
	"status" text DEFAULT 'ready_for_pickup' NOT NULL,
	"idempotency_key" text NOT NULL,
	"picked_up_at" timestamp with time zone,
	"delivered_at" timestamp with time zone,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."shipping_providers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"provider_type" text DEFAULT 'manufacturer_managed' NOT NULL,
	"volumetric_divisor" integer DEFAULT 5000 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."shipping_rate_rules" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"provider_id" uuid,
	"zone_id" uuid,
	"name" text NOT NULL,
	"pricing_method" text DEFAULT 'weight' NOT NULL,
	"base_charge" numeric(14, 2) DEFAULT '0' NOT NULL,
	"per_kg_rate" numeric(14, 2) DEFAULT '0' NOT NULL,
	"cod_handling_fee" numeric(14, 2) DEFAULT '0' NOT NULL,
	"free_shipping_threshold" numeric(14, 2),
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."shipping_zones" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "manufacturing"."factory_profiles" ADD COLUMN "next_shipment_seq" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "manufacturing"."factory_profiles" ADD COLUMN "next_delivery_run_seq" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "manufacturing"."factory_profiles" ADD COLUMN "next_cod_collection_seq" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "manufacturing"."factory_profiles" ADD COLUMN "next_rto_seq" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "manufacturing"."cod_collections" ADD CONSTRAINT "cod_collections_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."cod_collections" ADD CONSTRAINT "cod_collections_shipment_id_shipments_id_fk" FOREIGN KEY ("shipment_id") REFERENCES "manufacturing"."shipments"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."cod_collections" ADD CONSTRAINT "cod_collections_partner_id_delivery_partners_id_fk" FOREIGN KEY ("partner_id") REFERENCES "manufacturing"."delivery_partners"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."cod_reconciliations" ADD CONSTRAINT "cod_reconciliations_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."cod_reconciliations" ADD CONSTRAINT "cod_reconciliations_cod_collection_id_cod_collections_id_fk" FOREIGN KEY ("cod_collection_id") REFERENCES "manufacturing"."cod_collections"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."cod_reconciliations" ADD CONSTRAINT "cod_reconciliations_reconciled_by_users_id_fk" FOREIGN KEY ("reconciled_by") REFERENCES "platform"."users"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."delivery_assignments" ADD CONSTRAINT "delivery_assignments_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."delivery_assignments" ADD CONSTRAINT "delivery_assignments_shipment_id_shipments_id_fk" FOREIGN KEY ("shipment_id") REFERENCES "manufacturing"."shipments"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."delivery_assignments" ADD CONSTRAINT "delivery_assignments_partner_id_delivery_partners_id_fk" FOREIGN KEY ("partner_id") REFERENCES "manufacturing"."delivery_partners"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."delivery_assignments" ADD CONSTRAINT "delivery_assignments_vehicle_id_delivery_vehicles_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "manufacturing"."delivery_vehicles"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."delivery_assignments" ADD CONSTRAINT "delivery_assignments_assigned_by_users_id_fk" FOREIGN KEY ("assigned_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."delivery_attempts" ADD CONSTRAINT "delivery_attempts_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."delivery_attempts" ADD CONSTRAINT "delivery_attempts_shipment_id_shipments_id_fk" FOREIGN KEY ("shipment_id") REFERENCES "manufacturing"."shipments"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."delivery_attempts" ADD CONSTRAINT "delivery_attempts_partner_id_delivery_partners_id_fk" FOREIGN KEY ("partner_id") REFERENCES "manufacturing"."delivery_partners"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."delivery_partners" ADD CONSTRAINT "delivery_partners_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."delivery_partners" ADD CONSTRAINT "delivery_partners_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."delivery_partners" ADD CONSTRAINT "delivery_partners_employee_id_factory_employees_id_fk" FOREIGN KEY ("employee_id") REFERENCES "manufacturing"."factory_employees"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."delivery_runs" ADD CONSTRAINT "delivery_runs_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."delivery_runs" ADD CONSTRAINT "delivery_runs_warehouse_id_warehouses_id_fk" FOREIGN KEY ("warehouse_id") REFERENCES "manufacturing"."warehouses"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."delivery_runs" ADD CONSTRAINT "delivery_runs_partner_id_delivery_partners_id_fk" FOREIGN KEY ("partner_id") REFERENCES "manufacturing"."delivery_partners"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."delivery_runs" ADD CONSTRAINT "delivery_runs_vehicle_id_delivery_vehicles_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "manufacturing"."delivery_vehicles"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."delivery_stops" ADD CONSTRAINT "delivery_stops_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."delivery_stops" ADD CONSTRAINT "delivery_stops_run_id_delivery_runs_id_fk" FOREIGN KEY ("run_id") REFERENCES "manufacturing"."delivery_runs"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."delivery_stops" ADD CONSTRAINT "delivery_stops_shipment_id_shipments_id_fk" FOREIGN KEY ("shipment_id") REFERENCES "manufacturing"."shipments"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."delivery_vehicles" ADD CONSTRAINT "delivery_vehicles_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."delivery_vehicles" ADD CONSTRAINT "delivery_vehicles_assigned_driver_id_delivery_partners_id_fk" FOREIGN KEY ("assigned_driver_id") REFERENCES "manufacturing"."delivery_partners"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."delivery_verifications" ADD CONSTRAINT "delivery_verifications_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."delivery_verifications" ADD CONSTRAINT "delivery_verifications_shipment_id_shipments_id_fk" FOREIGN KEY ("shipment_id") REFERENCES "manufacturing"."shipments"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."proof_of_delivery" ADD CONSTRAINT "proof_of_delivery_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."proof_of_delivery" ADD CONSTRAINT "proof_of_delivery_shipment_id_shipments_id_fk" FOREIGN KEY ("shipment_id") REFERENCES "manufacturing"."shipments"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."proof_of_delivery" ADD CONSTRAINT "proof_of_delivery_delivered_by_user_id_users_id_fk" FOREIGN KEY ("delivered_by_user_id") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."rto_shipments" ADD CONSTRAINT "rto_shipments_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."rto_shipments" ADD CONSTRAINT "rto_shipments_original_shipment_id_shipments_id_fk" FOREIGN KEY ("original_shipment_id") REFERENCES "manufacturing"."shipments"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."rto_shipments" ADD CONSTRAINT "rto_shipments_destination_warehouse_id_warehouses_id_fk" FOREIGN KEY ("destination_warehouse_id") REFERENCES "manufacturing"."warehouses"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."rto_shipments" ADD CONSTRAINT "rto_shipments_return_receipt_id_return_receipts_id_fk" FOREIGN KEY ("return_receipt_id") REFERENCES "manufacturing"."return_receipts"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."rto_shipments" ADD CONSTRAINT "rto_shipments_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."service_areas" ADD CONSTRAINT "service_areas_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."service_areas" ADD CONSTRAINT "service_areas_warehouse_id_warehouses_id_fk" FOREIGN KEY ("warehouse_id") REFERENCES "manufacturing"."warehouses"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."service_areas" ADD CONSTRAINT "service_areas_zone_id_shipping_zones_id_fk" FOREIGN KEY ("zone_id") REFERENCES "manufacturing"."shipping_zones"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."shipment_events" ADD CONSTRAINT "shipment_events_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."shipment_events" ADD CONSTRAINT "shipment_events_shipment_id_shipments_id_fk" FOREIGN KEY ("shipment_id") REFERENCES "manufacturing"."shipments"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."shipment_events" ADD CONSTRAINT "shipment_events_actor_user_id_users_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."shipment_exceptions" ADD CONSTRAINT "shipment_exceptions_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."shipment_exceptions" ADD CONSTRAINT "shipment_exceptions_shipment_id_shipments_id_fk" FOREIGN KEY ("shipment_id") REFERENCES "manufacturing"."shipments"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."shipment_exceptions" ADD CONSTRAINT "shipment_exceptions_reported_by_users_id_fk" FOREIGN KEY ("reported_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."shipment_packages" ADD CONSTRAINT "shipment_packages_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."shipment_packages" ADD CONSTRAINT "shipment_packages_shipment_id_shipments_id_fk" FOREIGN KEY ("shipment_id") REFERENCES "manufacturing"."shipments"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."shipment_packages" ADD CONSTRAINT "shipment_packages_package_id_fulfillment_packages_id_fk" FOREIGN KEY ("package_id") REFERENCES "manufacturing"."fulfillment_packages"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."shipments" ADD CONSTRAINT "shipments_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."shipments" ADD CONSTRAINT "shipments_warehouse_id_warehouses_id_fk" FOREIGN KEY ("warehouse_id") REFERENCES "manufacturing"."warehouses"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."shipments" ADD CONSTRAINT "shipments_fulfillment_order_id_fulfillment_orders_id_fk" FOREIGN KEY ("fulfillment_order_id") REFERENCES "manufacturing"."fulfillment_orders"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."shipments" ADD CONSTRAINT "shipments_provider_id_shipping_providers_id_fk" FOREIGN KEY ("provider_id") REFERENCES "manufacturing"."shipping_providers"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."shipments" ADD CONSTRAINT "shipments_assigned_partner_id_delivery_partners_id_fk" FOREIGN KEY ("assigned_partner_id") REFERENCES "manufacturing"."delivery_partners"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."shipments" ADD CONSTRAINT "shipments_assigned_vehicle_id_delivery_vehicles_id_fk" FOREIGN KEY ("assigned_vehicle_id") REFERENCES "manufacturing"."delivery_vehicles"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."shipments" ADD CONSTRAINT "shipments_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."shipping_providers" ADD CONSTRAINT "shipping_providers_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."shipping_rate_rules" ADD CONSTRAINT "shipping_rate_rules_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."shipping_rate_rules" ADD CONSTRAINT "shipping_rate_rules_provider_id_shipping_providers_id_fk" FOREIGN KEY ("provider_id") REFERENCES "manufacturing"."shipping_providers"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."shipping_rate_rules" ADD CONSTRAINT "shipping_rate_rules_zone_id_shipping_zones_id_fk" FOREIGN KEY ("zone_id") REFERENCES "manufacturing"."shipping_zones"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."shipping_zones" ADD CONSTRAINT "shipping_zones_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_cod_collections_ship" ON "manufacturing"."cod_collections" USING btree ("shipment_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_cod_collections_idemp" ON "manufacturing"."cod_collections" USING btree ("organization_id","idempotency_key");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_cod_recon_col" ON "manufacturing"."cod_reconciliations" USING btree ("cod_collection_id");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_delivery_assignments_ship" ON "manufacturing"."delivery_assignments" USING btree ("shipment_id");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_delivery_attempts_ship" ON "manufacturing"."delivery_attempts" USING btree ("shipment_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_delivery_partners_org_code" ON "manufacturing"."delivery_partners" USING btree ("organization_id","partner_code");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_delivery_runs_org_num" ON "manufacturing"."delivery_runs" USING btree ("organization_id","run_number");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_delivery_stops_run" ON "manufacturing"."delivery_stops" USING btree ("run_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_delivery_vehicles_org_reg" ON "manufacturing"."delivery_vehicles" USING btree ("organization_id","registration_ref");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_delivery_verif_ship" ON "manufacturing"."delivery_verifications" USING btree ("shipment_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_pod_shipment" ON "manufacturing"."proof_of_delivery" USING btree ("shipment_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_pod_idemp" ON "manufacturing"."proof_of_delivery" USING btree ("organization_id","idempotency_key");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_rto_org_num" ON "manufacturing"."rto_shipments" USING btree ("organization_id","rto_number");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_rto_orig_ship" ON "manufacturing"."rto_shipments" USING btree ("original_shipment_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_service_areas_org_pin" ON "manufacturing"."service_areas" USING btree ("organization_id","pin_code");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_service_areas_pin" ON "manufacturing"."service_areas" USING btree ("pin_code");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_shipment_events_ship" ON "manufacturing"."shipment_events" USING btree ("shipment_id");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_shipment_exceptions_ship" ON "manufacturing"."shipment_exceptions" USING btree ("shipment_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_shipment_packages_pkg" ON "manufacturing"."shipment_packages" USING btree ("shipment_id","package_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_shipments_org_num" ON "manufacturing"."shipments" USING btree ("organization_id","shipment_number");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_shipments_tracking" ON "manufacturing"."shipments" USING btree ("tracking_number");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_shipments_org_idemp" ON "manufacturing"."shipments" USING btree ("organization_id","idempotency_key");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_shipments_org_status" ON "manufacturing"."shipments" USING btree ("organization_id","status");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_shipments_partner" ON "manufacturing"."shipments" USING btree ("assigned_partner_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_shipping_providers_org_code" ON "manufacturing"."shipping_providers" USING btree ("organization_id","code");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_shipping_rates_org" ON "manufacturing"."shipping_rate_rules" USING btree ("organization_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_shipping_zones_org_code" ON "manufacturing"."shipping_zones" USING btree ("organization_id","code");