CREATE TABLE "manufacturing"."crm_communications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"customer_id" uuid,
	"lead_id" uuid,
	"channel" text DEFAULT 'phone_call' NOT NULL,
	"direction" text DEFAULT 'outbound' NOT NULL,
	"summary" text NOT NULL,
	"is_provider_confirmed" boolean DEFAULT false NOT NULL,
	"actor_user_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."crm_follow_ups" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"customer_id" uuid,
	"lead_id" uuid,
	"title" text NOT NULL,
	"follow_up_type" text DEFAULT 'phone_call' NOT NULL,
	"assigned_employee_id" uuid,
	"scheduled_at" timestamp with time zone NOT NULL,
	"priority" text DEFAULT 'medium' NOT NULL,
	"description" text,
	"status" text DEFAULT 'pending' NOT NULL,
	"completed_at" timestamp with time zone,
	"completion_notes" text,
	"next_follow_up_at" timestamp with time zone,
	"created_by_user_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_manufacturing_crm_followups_target" CHECK ("manufacturing"."crm_follow_ups"."customer_id" IS NOT NULL OR "manufacturing"."crm_follow_ups"."lead_id" IS NOT NULL)
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."crm_lead_stage_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"lead_id" uuid NOT NULL,
	"from_stage" text,
	"to_stage" text NOT NULL,
	"reason" text,
	"changed_by_user_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."crm_leads" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"lead_code" text NOT NULL,
	"contact_name" text NOT NULL,
	"business_name" text,
	"customer_type" text DEFAULT 'wholesale_buyer' NOT NULL,
	"mobile" text,
	"email" text,
	"source" text DEFAULT 'manual' NOT NULL,
	"stage" text DEFAULT 'new' NOT NULL,
	"priority" text DEFAULT 'medium' NOT NULL,
	"product_id" uuid,
	"variant_id" uuid,
	"product_interest_summary" text,
	"requested_quantity" numeric(14, 4),
	"requested_unit_code" text,
	"estimated_value_inr" numeric(14, 2),
	"lost_reason" text,
	"source_enquiry_id" uuid,
	"converted_customer_id" uuid,
	"converted_at" timestamp with time zone,
	"assigned_employee_id" uuid,
	"next_follow_up_at" timestamp with time zone,
	"notes" text,
	"version" integer DEFAULT 1 NOT NULL,
	"created_by_user_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."customer_addresses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"customer_id" uuid NOT NULL,
	"address_type" text DEFAULT 'billing' NOT NULL,
	"label" text,
	"contact_person" text,
	"line1" text NOT NULL,
	"line2" text,
	"city" text NOT NULL,
	"district" text,
	"state" text NOT NULL,
	"pin_code" text NOT NULL,
	"country" text DEFAULT 'India' NOT NULL,
	"is_default_billing" boolean DEFAULT false NOT NULL,
	"is_default_shipping" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."customer_contacts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"customer_id" uuid NOT NULL,
	"name" text NOT NULL,
	"designation" text,
	"department" text,
	"role_label" text,
	"mobile" text,
	"email" text,
	"preferred_contact_method" text DEFAULT 'phone',
	"is_primary" boolean DEFAULT false NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."customer_credit_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"customer_id" uuid NOT NULL,
	"requested_limit_inr" numeric(14, 2) NOT NULL,
	"previous_limit_inr" numeric(14, 2) NOT NULL,
	"payment_terms" text DEFAULT 'net_15' NOT NULL,
	"reason" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"requested_by_user_id" uuid,
	"reviewed_by_user_id" uuid,
	"reviewed_at" timestamp with time zone,
	"review_note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_manufacturing_cust_credit_req_non_neg" CHECK ("manufacturing"."customer_credit_requests"."requested_limit_inr" >= 0),
	CONSTRAINT "chk_manufacturing_cust_credit_req_status" CHECK ("manufacturing"."customer_credit_requests"."status" IN ('pending', 'approved', 'rejected'))
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."customer_pricing_agreements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"customer_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"variant_id" uuid,
	"pricing_mode" text DEFAULT 'fixed_price' NOT NULL,
	"unit_price_inr" numeric(14, 4),
	"discount_value" numeric(10, 4),
	"unit_code" text DEFAULT 'PCS' NOT NULL,
	"min_quantity" numeric(14, 4) DEFAULT '1' NOT NULL,
	"effective_from" timestamp with time zone NOT NULL,
	"effective_to" timestamp with time zone,
	"is_active" boolean DEFAULT true NOT NULL,
	"approved_by_user_id" uuid,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_manufacturing_cust_pricing_min_qty" CHECK ("manufacturing"."customer_pricing_agreements"."min_quantity" > 0)
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."customer_pricing_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"agreement_id" uuid NOT NULL,
	"customer_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"previous_summary" text,
	"new_summary" text NOT NULL,
	"reason" text,
	"changed_by_user_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."customers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"customer_code" text NOT NULL,
	"name" text NOT NULL,
	"business_name" text,
	"legal_business_name" text,
	"customer_type" text DEFAULT 'retail_shopkeeper' NOT NULL,
	"segment" text DEFAULT 'b2b' NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"source" text DEFAULT 'manual' NOT NULL,
	"primary_contact_name" text,
	"mobile" text,
	"alternate_mobile" text,
	"email" text,
	"whatsapp" text,
	"preferred_contact_method" text DEFAULT 'phone',
	"gst_status" text DEFAULT 'unregistered' NOT NULL,
	"gstin" text,
	"gst_verification_status" text DEFAULT 'unverified' NOT NULL,
	"website" text,
	"payment_terms" text DEFAULT 'advance' NOT NULL,
	"custom_payment_days" integer,
	"pricing_category" text DEFAULT 'standard' NOT NULL,
	"credit_eligible" boolean DEFAULT false NOT NULL,
	"approved_credit_limit" numeric(14, 2) DEFAULT '0.00' NOT NULL,
	"credit_status" text DEFAULT 'not_enabled' NOT NULL,
	"assigned_employee_id" uuid,
	"tags" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"notes" text,
	"source_lead_id" uuid,
	"created_by_user_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_manufacturing_customers_credit_non_negative" CHECK ("manufacturing"."customers"."approved_credit_limit" >= 0),
	CONSTRAINT "chk_manufacturing_customers_segment" CHECK ("manufacturing"."customers"."segment" IN ('b2b', 'b2c'))
);
--> statement-breakpoint
ALTER TABLE "manufacturing"."factory_profiles" ADD COLUMN "customer_code_prefix" text DEFAULT 'CUST' NOT NULL;--> statement-breakpoint
ALTER TABLE "manufacturing"."factory_profiles" ADD COLUMN "next_customer_seq" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "manufacturing"."factory_profiles" ADD COLUMN "next_lead_seq" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "manufacturing"."crm_communications" ADD CONSTRAINT "crm_communications_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."crm_communications" ADD CONSTRAINT "crm_communications_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "manufacturing"."customers"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."crm_communications" ADD CONSTRAINT "crm_communications_lead_id_crm_leads_id_fk" FOREIGN KEY ("lead_id") REFERENCES "manufacturing"."crm_leads"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."crm_communications" ADD CONSTRAINT "crm_communications_actor_user_id_users_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."crm_follow_ups" ADD CONSTRAINT "crm_follow_ups_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."crm_follow_ups" ADD CONSTRAINT "crm_follow_ups_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "manufacturing"."customers"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."crm_follow_ups" ADD CONSTRAINT "crm_follow_ups_lead_id_crm_leads_id_fk" FOREIGN KEY ("lead_id") REFERENCES "manufacturing"."crm_leads"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."crm_follow_ups" ADD CONSTRAINT "crm_follow_ups_assigned_employee_id_factory_employees_id_fk" FOREIGN KEY ("assigned_employee_id") REFERENCES "manufacturing"."factory_employees"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."crm_follow_ups" ADD CONSTRAINT "crm_follow_ups_created_by_user_id_users_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."crm_lead_stage_history" ADD CONSTRAINT "crm_lead_stage_history_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."crm_lead_stage_history" ADD CONSTRAINT "crm_lead_stage_history_lead_id_crm_leads_id_fk" FOREIGN KEY ("lead_id") REFERENCES "manufacturing"."crm_leads"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."crm_lead_stage_history" ADD CONSTRAINT "crm_lead_stage_history_changed_by_user_id_users_id_fk" FOREIGN KEY ("changed_by_user_id") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."crm_leads" ADD CONSTRAINT "crm_leads_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."crm_leads" ADD CONSTRAINT "crm_leads_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "manufacturing"."products"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."crm_leads" ADD CONSTRAINT "crm_leads_variant_id_product_variants_id_fk" FOREIGN KEY ("variant_id") REFERENCES "manufacturing"."product_variants"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."crm_leads" ADD CONSTRAINT "crm_leads_source_enquiry_id_public_enquiries_id_fk" FOREIGN KEY ("source_enquiry_id") REFERENCES "manufacturing"."public_enquiries"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."crm_leads" ADD CONSTRAINT "crm_leads_converted_customer_id_customers_id_fk" FOREIGN KEY ("converted_customer_id") REFERENCES "manufacturing"."customers"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."crm_leads" ADD CONSTRAINT "crm_leads_assigned_employee_id_factory_employees_id_fk" FOREIGN KEY ("assigned_employee_id") REFERENCES "manufacturing"."factory_employees"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."crm_leads" ADD CONSTRAINT "crm_leads_created_by_user_id_users_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."customer_addresses" ADD CONSTRAINT "customer_addresses_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."customer_addresses" ADD CONSTRAINT "customer_addresses_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "manufacturing"."customers"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."customer_contacts" ADD CONSTRAINT "customer_contacts_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."customer_contacts" ADD CONSTRAINT "customer_contacts_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "manufacturing"."customers"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."customer_credit_requests" ADD CONSTRAINT "customer_credit_requests_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."customer_credit_requests" ADD CONSTRAINT "customer_credit_requests_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "manufacturing"."customers"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."customer_credit_requests" ADD CONSTRAINT "customer_credit_requests_requested_by_user_id_users_id_fk" FOREIGN KEY ("requested_by_user_id") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."customer_credit_requests" ADD CONSTRAINT "customer_credit_requests_reviewed_by_user_id_users_id_fk" FOREIGN KEY ("reviewed_by_user_id") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."customer_pricing_agreements" ADD CONSTRAINT "customer_pricing_agreements_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."customer_pricing_agreements" ADD CONSTRAINT "customer_pricing_agreements_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "manufacturing"."customers"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."customer_pricing_agreements" ADD CONSTRAINT "customer_pricing_agreements_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "manufacturing"."products"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."customer_pricing_agreements" ADD CONSTRAINT "customer_pricing_agreements_variant_id_product_variants_id_fk" FOREIGN KEY ("variant_id") REFERENCES "manufacturing"."product_variants"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."customer_pricing_agreements" ADD CONSTRAINT "customer_pricing_agreements_approved_by_user_id_users_id_fk" FOREIGN KEY ("approved_by_user_id") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."customer_pricing_history" ADD CONSTRAINT "customer_pricing_history_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."customer_pricing_history" ADD CONSTRAINT "customer_pricing_history_agreement_id_customer_pricing_agreements_id_fk" FOREIGN KEY ("agreement_id") REFERENCES "manufacturing"."customer_pricing_agreements"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."customer_pricing_history" ADD CONSTRAINT "customer_pricing_history_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "manufacturing"."customers"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."customer_pricing_history" ADD CONSTRAINT "customer_pricing_history_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "manufacturing"."products"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."customer_pricing_history" ADD CONSTRAINT "customer_pricing_history_changed_by_user_id_users_id_fk" FOREIGN KEY ("changed_by_user_id") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."customers" ADD CONSTRAINT "customers_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."customers" ADD CONSTRAINT "customers_assigned_employee_id_factory_employees_id_fk" FOREIGN KEY ("assigned_employee_id") REFERENCES "manufacturing"."factory_employees"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."customers" ADD CONSTRAINT "customers_created_by_user_id_users_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
CREATE INDEX "idx_manufacturing_crm_comms_customer" ON "manufacturing"."crm_communications" USING btree ("customer_id");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_crm_comms_lead" ON "manufacturing"."crm_communications" USING btree ("lead_id");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_crm_followups_org_status_scheduled" ON "manufacturing"."crm_follow_ups" USING btree ("organization_id","status","scheduled_at");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_crm_lead_stage_history_lead" ON "manufacturing"."crm_lead_stage_history" USING btree ("lead_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_crm_leads_org_code" ON "manufacturing"."crm_leads" USING btree ("organization_id","lead_code");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_crm_leads_source_enquiry" ON "manufacturing"."crm_leads" USING btree ("source_enquiry_id");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_crm_leads_org_stage" ON "manufacturing"."crm_leads" USING btree ("organization_id","stage");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_crm_leads_org_assigned" ON "manufacturing"."crm_leads" USING btree ("organization_id","assigned_employee_id");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_customer_addresses_customer" ON "manufacturing"."customer_addresses" USING btree ("customer_id");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_customer_contacts_customer" ON "manufacturing"."customer_contacts" USING btree ("customer_id");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_cust_credit_req_org_status" ON "manufacturing"."customer_credit_requests" USING btree ("organization_id","status");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_cust_pricing_customer_product" ON "manufacturing"."customer_pricing_agreements" USING btree ("organization_id","customer_id","product_id");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_cust_pricing_history_customer" ON "manufacturing"."customer_pricing_history" USING btree ("customer_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_customers_org_code" ON "manufacturing"."customers" USING btree ("organization_id","customer_code");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_customers_org_status" ON "manufacturing"."customers" USING btree ("organization_id","status");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_customers_org_mobile" ON "manufacturing"."customers" USING btree ("organization_id","mobile");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_customers_org_gstin" ON "manufacturing"."customers" USING btree ("organization_id","gstin");