CREATE TABLE "manufacturing"."goods_receipt_lines" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"goods_receipt_id" uuid NOT NULL,
	"purchase_order_line_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"variant_id" uuid,
	"unit_id" uuid NOT NULL,
	"conversion_to_base" numeric(18, 6) DEFAULT '1' NOT NULL,
	"received_quantity" numeric(18, 4) NOT NULL,
	"accepted_quantity" numeric(18, 4) NOT NULL,
	"rejected_quantity" numeric(18, 4) DEFAULT '0' NOT NULL,
	"returned_quantity" numeric(18, 4) DEFAULT '0' NOT NULL,
	"batch_number" text,
	"rejection_reason" text,
	CONSTRAINT "chk_manufacturing_grn_lines_received_pos" CHECK ("manufacturing"."goods_receipt_lines"."received_quantity" > 0),
	CONSTRAINT "chk_manufacturing_grn_lines_accepted_nonneg" CHECK ("manufacturing"."goods_receipt_lines"."accepted_quantity" >= 0),
	CONSTRAINT "chk_manufacturing_grn_lines_rejected_nonneg" CHECK ("manufacturing"."goods_receipt_lines"."rejected_quantity" >= 0),
	CONSTRAINT "chk_manufacturing_grn_lines_split_sum" CHECK ("manufacturing"."goods_receipt_lines"."accepted_quantity" + "manufacturing"."goods_receipt_lines"."rejected_quantity" = "manufacturing"."goods_receipt_lines"."received_quantity")
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."goods_receipts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"grn_number" text NOT NULL,
	"purchase_order_id" uuid NOT NULL,
	"supplier_id" uuid NOT NULL,
	"receipt_date" date NOT NULL,
	"supplier_challan_number" text,
	"vehicle_number" text,
	"transporter_name" text,
	"received_by_user_id" uuid,
	"status" text DEFAULT 'received' NOT NULL,
	"inventory_posting_status" text DEFAULT 'pending_phase_11_inventory' NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."invoice_receipt_allocations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"supplier_invoice_id" uuid NOT NULL,
	"goods_receipt_id" uuid NOT NULL,
	"allocated_amount" numeric(14, 2) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."procurement_discrepancies" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"supplier_id" uuid NOT NULL,
	"purchase_order_id" uuid,
	"goods_receipt_id" uuid,
	"supplier_invoice_id" uuid,
	"discrepancy_type" text NOT NULL,
	"description" text NOT NULL,
	"variance_amount" numeric(14, 2),
	"status" text DEFAULT 'open' NOT NULL,
	"resolution_notes" text,
	"resolved_by" uuid,
	"resolved_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."purchase_order_lines" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"purchase_order_id" uuid NOT NULL,
	"requisition_line_id" uuid,
	"product_id" uuid NOT NULL,
	"variant_id" uuid,
	"unit_id" uuid NOT NULL,
	"conversion_to_base" numeric(18, 6) DEFAULT '1' NOT NULL,
	"ordered_quantity" numeric(18, 4) NOT NULL,
	"received_quantity" numeric(18, 4) DEFAULT '0' NOT NULL,
	"rejected_quantity" numeric(18, 4) DEFAULT '0' NOT NULL,
	"returned_quantity" numeric(18, 4) DEFAULT '0' NOT NULL,
	"billed_quantity" numeric(18, 4) DEFAULT '0' NOT NULL,
	"unit_price" numeric(14, 4) NOT NULL,
	"discount_percent" numeric(6, 3) DEFAULT '0' NOT NULL,
	"tax_id" uuid,
	"tax_rate_percent" numeric(6, 3) DEFAULT '0' NOT NULL,
	"line_subtotal" numeric(14, 2) NOT NULL,
	"line_discount_amount" numeric(14, 2) DEFAULT '0' NOT NULL,
	"line_tax_amount" numeric(14, 2) DEFAULT '0' NOT NULL,
	"line_total" numeric(14, 2) NOT NULL,
	"remarks" text,
	CONSTRAINT "chk_manufacturing_po_lines_ordered_pos" CHECK ("manufacturing"."purchase_order_lines"."ordered_quantity" > 0),
	CONSTRAINT "chk_manufacturing_po_lines_received_nonneg" CHECK ("manufacturing"."purchase_order_lines"."received_quantity" >= 0),
	CONSTRAINT "chk_manufacturing_po_lines_conv_pos" CHECK ("manufacturing"."purchase_order_lines"."conversion_to_base" > 0)
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."purchase_order_revisions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"purchase_order_id" uuid NOT NULL,
	"revision_number" integer NOT NULL,
	"reason" text NOT NULL,
	"previous_snapshot" jsonb NOT NULL,
	"revised_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."purchase_orders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"po_number" text NOT NULL,
	"revision_number" integer DEFAULT 1 NOT NULL,
	"supplier_id" uuid NOT NULL,
	"requisition_id" uuid,
	"quotation_id" uuid,
	"order_date" date NOT NULL,
	"expected_delivery_date" date NOT NULL,
	"payment_term" text DEFAULT 'net_30' NOT NULL,
	"delivery_address" text,
	"currency" text DEFAULT 'INR' NOT NULL,
	"subtotal_amount" numeric(14, 2) DEFAULT '0' NOT NULL,
	"discount_total" numeric(14, 2) DEFAULT '0' NOT NULL,
	"tax_total" numeric(14, 2) DEFAULT '0' NOT NULL,
	"freight_charges" numeric(14, 2) DEFAULT '0' NOT NULL,
	"other_charges" numeric(14, 2) DEFAULT '0' NOT NULL,
	"grand_total" numeric(14, 2) DEFAULT '0' NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"approved_by" uuid,
	"approved_at" timestamp with time zone,
	"sent_at" timestamp with time zone,
	"cancellation_reason" text,
	"terms_and_conditions" text,
	"notes" text,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_manufacturing_purchase_orders_rev_pos" CHECK ("manufacturing"."purchase_orders"."revision_number" >= 1)
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."purchase_requisition_lines" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"requisition_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"variant_id" uuid,
	"unit_id" uuid NOT NULL,
	"requested_quantity" numeric(18, 4) NOT NULL,
	"converted_po_quantity" numeric(18, 4) DEFAULT '0' NOT NULL,
	"estimated_unit_cost" numeric(14, 4),
	"preferred_supplier_id" uuid,
	"specification_notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_manufacturing_pr_lines_qty_pos" CHECK ("manufacturing"."purchase_requisition_lines"."requested_quantity" > 0),
	CONSTRAINT "chk_manufacturing_pr_lines_conv_nonneg" CHECK ("manufacturing"."purchase_requisition_lines"."converted_po_quantity" >= 0)
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."purchase_requisitions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"requisition_number" text NOT NULL,
	"department_id" uuid,
	"requested_by_employee_id" uuid,
	"requested_by_user_id" uuid,
	"priority" text DEFAULT 'normal' NOT NULL,
	"required_by_date" date NOT NULL,
	"purpose" text NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"approved_by" uuid,
	"approved_at" timestamp with time zone,
	"rejection_reason" text,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."purchase_return_lines" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"purchase_return_id" uuid NOT NULL,
	"goods_receipt_line_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"return_quantity" numeric(18, 4) NOT NULL,
	"unit_price" numeric(14, 4) NOT NULL,
	"line_total" numeric(14, 2) NOT NULL,
	"reason" text,
	CONSTRAINT "chk_manufacturing_purchase_return_lines_qty_pos" CHECK ("manufacturing"."purchase_return_lines"."return_quantity" > 0)
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."purchase_returns" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"return_number" text NOT NULL,
	"supplier_id" uuid NOT NULL,
	"purchase_order_id" uuid NOT NULL,
	"goods_receipt_id" uuid NOT NULL,
	"return_date" date NOT NULL,
	"reason" text NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"total_return_amount" numeric(14, 2) DEFAULT '0' NOT NULL,
	"approved_by" uuid,
	"approved_at" timestamp with time zone,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."purchase_rfq_suppliers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"rfq_id" uuid NOT NULL,
	"supplier_id" uuid NOT NULL,
	"invited_at" timestamp with time zone DEFAULT now() NOT NULL,
	"responded_at" timestamp with time zone,
	"response_status" text DEFAULT 'invited' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."purchase_rfqs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"rfq_number" text NOT NULL,
	"title" text NOT NULL,
	"requisition_id" uuid,
	"issue_date" date NOT NULL,
	"response_deadline" date NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"terms_and_conditions" text,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."supplier_addresses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"supplier_id" uuid NOT NULL,
	"address_type" text DEFAULT 'registered' NOT NULL,
	"label" text,
	"line1" text NOT NULL,
	"line2" text,
	"city" text NOT NULL,
	"state" text NOT NULL,
	"postal_code" text NOT NULL,
	"country" text DEFAULT 'India' NOT NULL,
	"is_default" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."supplier_contacts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"supplier_id" uuid NOT NULL,
	"full_name" text NOT NULL,
	"designation" text,
	"email" text,
	"phone" text,
	"is_primary" boolean DEFAULT false NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."supplier_invoice_lines" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"supplier_invoice_id" uuid NOT NULL,
	"purchase_order_line_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"billed_quantity" numeric(18, 4) NOT NULL,
	"billed_unit_price" numeric(14, 4) NOT NULL,
	"tax_amount" numeric(14, 2) DEFAULT '0' NOT NULL,
	"line_total" numeric(14, 2) NOT NULL,
	CONSTRAINT "chk_manufacturing_supplier_invoice_lines_qty_pos" CHECK ("manufacturing"."supplier_invoice_lines"."billed_quantity" > 0)
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."supplier_invoices" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"supplier_id" uuid NOT NULL,
	"purchase_order_id" uuid NOT NULL,
	"supplier_invoice_number" text NOT NULL,
	"invoice_date" date NOT NULL,
	"due_date" date NOT NULL,
	"currency" text DEFAULT 'INR' NOT NULL,
	"subtotal_amount" numeric(14, 2) NOT NULL,
	"tax_amount" numeric(14, 2) DEFAULT '0' NOT NULL,
	"other_charges" numeric(14, 2) DEFAULT '0' NOT NULL,
	"total_amount" numeric(14, 2) NOT NULL,
	"match_status" text DEFAULT 'not_checked' NOT NULL,
	"status" text DEFAULT 'registered' NOT NULL,
	"ap_posting_status" text DEFAULT 'pending_phase_15_accounts' NOT NULL,
	"discrepancy_summary" text,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."supplier_materials" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"supplier_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"variant_id" uuid,
	"supplier_sku" text,
	"supplier_product_name" text,
	"purchase_unit_id" uuid NOT NULL,
	"conversion_to_base" numeric(18, 6) DEFAULT '1' NOT NULL,
	"min_order_quantity" numeric(18, 4) DEFAULT '1' NOT NULL,
	"lead_time_days" integer DEFAULT 7 NOT NULL,
	"last_quoted_price" numeric(14, 4),
	"is_preferred" boolean DEFAULT false NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_manufacturing_supplier_materials_conv_pos" CHECK ("manufacturing"."supplier_materials"."conversion_to_base" > 0),
	CONSTRAINT "chk_manufacturing_supplier_materials_moq_pos" CHECK ("manufacturing"."supplier_materials"."min_order_quantity" > 0)
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."supplier_pricing_agreements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"supplier_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"variant_id" uuid,
	"unit_id" uuid NOT NULL,
	"agreed_unit_price" numeric(14, 4) NOT NULL,
	"currency" text DEFAULT 'INR' NOT NULL,
	"min_quantity" numeric(18, 4) DEFAULT '1' NOT NULL,
	"effective_from" date NOT NULL,
	"effective_to" date,
	"status" text DEFAULT 'active' NOT NULL,
	"approved_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_manufacturing_supplier_pricing_price_pos" CHECK ("manufacturing"."supplier_pricing_agreements"."agreed_unit_price" >= 0)
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."supplier_quotation_lines" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"quotation_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"variant_id" uuid,
	"unit_id" uuid NOT NULL,
	"conversion_to_base" numeric(18, 6) DEFAULT '1' NOT NULL,
	"quantity" numeric(18, 4) NOT NULL,
	"unit_price" numeric(14, 4) NOT NULL,
	"discount_percent" numeric(6, 3) DEFAULT '0' NOT NULL,
	"tax_id" uuid,
	"tax_rate_percent" numeric(6, 3) DEFAULT '0' NOT NULL,
	"normalized_base_unit_cost" numeric(14, 4) NOT NULL,
	"line_total" numeric(14, 2) NOT NULL,
	"remarks" text,
	CONSTRAINT "chk_manufacturing_quotation_lines_qty_pos" CHECK ("manufacturing"."supplier_quotation_lines"."quantity" > 0),
	CONSTRAINT "chk_manufacturing_quotation_lines_conv_pos" CHECK ("manufacturing"."supplier_quotation_lines"."conversion_to_base" > 0)
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."supplier_quotations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"rfq_id" uuid,
	"supplier_id" uuid NOT NULL,
	"quotation_reference" text NOT NULL,
	"quotation_date" date NOT NULL,
	"valid_until" date NOT NULL,
	"payment_term" text DEFAULT 'net_30' NOT NULL,
	"freight_charges" numeric(14, 2) DEFAULT '0' NOT NULL,
	"subtotal_amount" numeric(14, 2) DEFAULT '0' NOT NULL,
	"tax_amount" numeric(14, 2) DEFAULT '0' NOT NULL,
	"total_amount" numeric(14, 2) DEFAULT '0' NOT NULL,
	"currency" text DEFAULT 'INR' NOT NULL,
	"delivery_lead_time_days" integer DEFAULT 7 NOT NULL,
	"status" text DEFAULT 'received' NOT NULL,
	"selection_justification" text,
	"selected_by" uuid,
	"selected_at" timestamp with time zone,
	"notes" text,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."suppliers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"supplier_code" text NOT NULL,
	"legal_name" text NOT NULL,
	"trade_name" text,
	"supplier_category" text NOT NULL,
	"status" text DEFAULT 'pending_approval' NOT NULL,
	"gst_type" text DEFAULT 'registered_regular' NOT NULL,
	"gstin" text,
	"pan" text,
	"msme_number" text,
	"payment_term" text DEFAULT 'net_30' NOT NULL,
	"currency" text DEFAULT 'INR' NOT NULL,
	"credit_limit" numeric(14, 2),
	"default_lead_time_days" integer DEFAULT 7 NOT NULL,
	"primary_email" text,
	"primary_phone" text,
	"website_url" text,
	"bank_account_name" text,
	"bank_name" text,
	"bank_account_last4" text,
	"bank_ifsc" text,
	"approved_by" uuid,
	"approved_at" timestamp with time zone,
	"notes" text,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_manufacturing_suppliers_status" CHECK ("manufacturing"."suppliers"."status" IN ('pending_approval', 'approved', 'active', 'inactive', 'on_hold', 'blacklisted', 'archived')),
	CONSTRAINT "chk_manufacturing_suppliers_lead_time" CHECK ("manufacturing"."suppliers"."default_lead_time_days" >= 0)
);
--> statement-breakpoint
ALTER TABLE "manufacturing"."factory_profiles" ADD COLUMN "supplier_code_prefix" text DEFAULT 'SUP' NOT NULL;--> statement-breakpoint
ALTER TABLE "manufacturing"."factory_profiles" ADD COLUMN "next_supplier_seq" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "manufacturing"."factory_profiles" ADD COLUMN "next_requisition_seq" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "manufacturing"."factory_profiles" ADD COLUMN "next_rfq_seq" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "manufacturing"."factory_profiles" ADD COLUMN "next_po_seq" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "manufacturing"."factory_profiles" ADD COLUMN "next_grn_seq" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "manufacturing"."factory_profiles" ADD COLUMN "next_return_seq" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "manufacturing"."goods_receipt_lines" ADD CONSTRAINT "goods_receipt_lines_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."goods_receipt_lines" ADD CONSTRAINT "goods_receipt_lines_goods_receipt_id_goods_receipts_id_fk" FOREIGN KEY ("goods_receipt_id") REFERENCES "manufacturing"."goods_receipts"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."goods_receipt_lines" ADD CONSTRAINT "goods_receipt_lines_purchase_order_line_id_purchase_order_lines_id_fk" FOREIGN KEY ("purchase_order_line_id") REFERENCES "manufacturing"."purchase_order_lines"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."goods_receipt_lines" ADD CONSTRAINT "goods_receipt_lines_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "manufacturing"."products"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."goods_receipt_lines" ADD CONSTRAINT "goods_receipt_lines_variant_id_product_variants_id_fk" FOREIGN KEY ("variant_id") REFERENCES "manufacturing"."product_variants"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."goods_receipt_lines" ADD CONSTRAINT "goods_receipt_lines_unit_id_measurement_units_id_fk" FOREIGN KEY ("unit_id") REFERENCES "manufacturing"."measurement_units"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."goods_receipts" ADD CONSTRAINT "goods_receipts_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."goods_receipts" ADD CONSTRAINT "goods_receipts_purchase_order_id_purchase_orders_id_fk" FOREIGN KEY ("purchase_order_id") REFERENCES "manufacturing"."purchase_orders"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."goods_receipts" ADD CONSTRAINT "goods_receipts_supplier_id_suppliers_id_fk" FOREIGN KEY ("supplier_id") REFERENCES "manufacturing"."suppliers"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."goods_receipts" ADD CONSTRAINT "goods_receipts_received_by_user_id_users_id_fk" FOREIGN KEY ("received_by_user_id") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."invoice_receipt_allocations" ADD CONSTRAINT "invoice_receipt_allocations_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."invoice_receipt_allocations" ADD CONSTRAINT "invoice_receipt_allocations_supplier_invoice_id_supplier_invoices_id_fk" FOREIGN KEY ("supplier_invoice_id") REFERENCES "manufacturing"."supplier_invoices"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."invoice_receipt_allocations" ADD CONSTRAINT "invoice_receipt_allocations_goods_receipt_id_goods_receipts_id_fk" FOREIGN KEY ("goods_receipt_id") REFERENCES "manufacturing"."goods_receipts"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."procurement_discrepancies" ADD CONSTRAINT "procurement_discrepancies_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."procurement_discrepancies" ADD CONSTRAINT "procurement_discrepancies_supplier_id_suppliers_id_fk" FOREIGN KEY ("supplier_id") REFERENCES "manufacturing"."suppliers"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."procurement_discrepancies" ADD CONSTRAINT "procurement_discrepancies_purchase_order_id_purchase_orders_id_fk" FOREIGN KEY ("purchase_order_id") REFERENCES "manufacturing"."purchase_orders"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."procurement_discrepancies" ADD CONSTRAINT "procurement_discrepancies_goods_receipt_id_goods_receipts_id_fk" FOREIGN KEY ("goods_receipt_id") REFERENCES "manufacturing"."goods_receipts"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."procurement_discrepancies" ADD CONSTRAINT "procurement_discrepancies_supplier_invoice_id_supplier_invoices_id_fk" FOREIGN KEY ("supplier_invoice_id") REFERENCES "manufacturing"."supplier_invoices"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."procurement_discrepancies" ADD CONSTRAINT "procurement_discrepancies_resolved_by_users_id_fk" FOREIGN KEY ("resolved_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."purchase_order_lines" ADD CONSTRAINT "purchase_order_lines_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."purchase_order_lines" ADD CONSTRAINT "purchase_order_lines_purchase_order_id_purchase_orders_id_fk" FOREIGN KEY ("purchase_order_id") REFERENCES "manufacturing"."purchase_orders"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."purchase_order_lines" ADD CONSTRAINT "purchase_order_lines_requisition_line_id_purchase_requisition_lines_id_fk" FOREIGN KEY ("requisition_line_id") REFERENCES "manufacturing"."purchase_requisition_lines"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."purchase_order_lines" ADD CONSTRAINT "purchase_order_lines_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "manufacturing"."products"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."purchase_order_lines" ADD CONSTRAINT "purchase_order_lines_variant_id_product_variants_id_fk" FOREIGN KEY ("variant_id") REFERENCES "manufacturing"."product_variants"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."purchase_order_lines" ADD CONSTRAINT "purchase_order_lines_unit_id_measurement_units_id_fk" FOREIGN KEY ("unit_id") REFERENCES "manufacturing"."measurement_units"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."purchase_order_lines" ADD CONSTRAINT "purchase_order_lines_tax_id_tax_masters_id_fk" FOREIGN KEY ("tax_id") REFERENCES "manufacturing"."tax_masters"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."purchase_order_revisions" ADD CONSTRAINT "purchase_order_revisions_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."purchase_order_revisions" ADD CONSTRAINT "purchase_order_revisions_purchase_order_id_purchase_orders_id_fk" FOREIGN KEY ("purchase_order_id") REFERENCES "manufacturing"."purchase_orders"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."purchase_order_revisions" ADD CONSTRAINT "purchase_order_revisions_revised_by_users_id_fk" FOREIGN KEY ("revised_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."purchase_orders" ADD CONSTRAINT "purchase_orders_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."purchase_orders" ADD CONSTRAINT "purchase_orders_supplier_id_suppliers_id_fk" FOREIGN KEY ("supplier_id") REFERENCES "manufacturing"."suppliers"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."purchase_orders" ADD CONSTRAINT "purchase_orders_requisition_id_purchase_requisitions_id_fk" FOREIGN KEY ("requisition_id") REFERENCES "manufacturing"."purchase_requisitions"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."purchase_orders" ADD CONSTRAINT "purchase_orders_quotation_id_supplier_quotations_id_fk" FOREIGN KEY ("quotation_id") REFERENCES "manufacturing"."supplier_quotations"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."purchase_orders" ADD CONSTRAINT "purchase_orders_approved_by_users_id_fk" FOREIGN KEY ("approved_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."purchase_orders" ADD CONSTRAINT "purchase_orders_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."purchase_requisition_lines" ADD CONSTRAINT "purchase_requisition_lines_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."purchase_requisition_lines" ADD CONSTRAINT "purchase_requisition_lines_requisition_id_purchase_requisitions_id_fk" FOREIGN KEY ("requisition_id") REFERENCES "manufacturing"."purchase_requisitions"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."purchase_requisition_lines" ADD CONSTRAINT "purchase_requisition_lines_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "manufacturing"."products"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."purchase_requisition_lines" ADD CONSTRAINT "purchase_requisition_lines_variant_id_product_variants_id_fk" FOREIGN KEY ("variant_id") REFERENCES "manufacturing"."product_variants"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."purchase_requisition_lines" ADD CONSTRAINT "purchase_requisition_lines_unit_id_measurement_units_id_fk" FOREIGN KEY ("unit_id") REFERENCES "manufacturing"."measurement_units"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."purchase_requisition_lines" ADD CONSTRAINT "purchase_requisition_lines_preferred_supplier_id_suppliers_id_fk" FOREIGN KEY ("preferred_supplier_id") REFERENCES "manufacturing"."suppliers"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."purchase_requisitions" ADD CONSTRAINT "purchase_requisitions_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."purchase_requisitions" ADD CONSTRAINT "purchase_requisitions_department_id_factory_departments_id_fk" FOREIGN KEY ("department_id") REFERENCES "manufacturing"."factory_departments"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."purchase_requisitions" ADD CONSTRAINT "purchase_requisitions_requested_by_employee_id_factory_employees_id_fk" FOREIGN KEY ("requested_by_employee_id") REFERENCES "manufacturing"."factory_employees"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."purchase_requisitions" ADD CONSTRAINT "purchase_requisitions_requested_by_user_id_users_id_fk" FOREIGN KEY ("requested_by_user_id") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."purchase_requisitions" ADD CONSTRAINT "purchase_requisitions_approved_by_users_id_fk" FOREIGN KEY ("approved_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."purchase_return_lines" ADD CONSTRAINT "purchase_return_lines_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."purchase_return_lines" ADD CONSTRAINT "purchase_return_lines_purchase_return_id_purchase_returns_id_fk" FOREIGN KEY ("purchase_return_id") REFERENCES "manufacturing"."purchase_returns"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."purchase_return_lines" ADD CONSTRAINT "purchase_return_lines_goods_receipt_line_id_goods_receipt_lines_id_fk" FOREIGN KEY ("goods_receipt_line_id") REFERENCES "manufacturing"."goods_receipt_lines"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."purchase_return_lines" ADD CONSTRAINT "purchase_return_lines_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "manufacturing"."products"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."purchase_returns" ADD CONSTRAINT "purchase_returns_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."purchase_returns" ADD CONSTRAINT "purchase_returns_supplier_id_suppliers_id_fk" FOREIGN KEY ("supplier_id") REFERENCES "manufacturing"."suppliers"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."purchase_returns" ADD CONSTRAINT "purchase_returns_purchase_order_id_purchase_orders_id_fk" FOREIGN KEY ("purchase_order_id") REFERENCES "manufacturing"."purchase_orders"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."purchase_returns" ADD CONSTRAINT "purchase_returns_goods_receipt_id_goods_receipts_id_fk" FOREIGN KEY ("goods_receipt_id") REFERENCES "manufacturing"."goods_receipts"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."purchase_returns" ADD CONSTRAINT "purchase_returns_approved_by_users_id_fk" FOREIGN KEY ("approved_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."purchase_returns" ADD CONSTRAINT "purchase_returns_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."purchase_rfq_suppliers" ADD CONSTRAINT "purchase_rfq_suppliers_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."purchase_rfq_suppliers" ADD CONSTRAINT "purchase_rfq_suppliers_rfq_id_purchase_rfqs_id_fk" FOREIGN KEY ("rfq_id") REFERENCES "manufacturing"."purchase_rfqs"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."purchase_rfq_suppliers" ADD CONSTRAINT "purchase_rfq_suppliers_supplier_id_suppliers_id_fk" FOREIGN KEY ("supplier_id") REFERENCES "manufacturing"."suppliers"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."purchase_rfqs" ADD CONSTRAINT "purchase_rfqs_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."purchase_rfqs" ADD CONSTRAINT "purchase_rfqs_requisition_id_purchase_requisitions_id_fk" FOREIGN KEY ("requisition_id") REFERENCES "manufacturing"."purchase_requisitions"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."purchase_rfqs" ADD CONSTRAINT "purchase_rfqs_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."supplier_addresses" ADD CONSTRAINT "supplier_addresses_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."supplier_addresses" ADD CONSTRAINT "supplier_addresses_supplier_id_suppliers_id_fk" FOREIGN KEY ("supplier_id") REFERENCES "manufacturing"."suppliers"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."supplier_contacts" ADD CONSTRAINT "supplier_contacts_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."supplier_contacts" ADD CONSTRAINT "supplier_contacts_supplier_id_suppliers_id_fk" FOREIGN KEY ("supplier_id") REFERENCES "manufacturing"."suppliers"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."supplier_invoice_lines" ADD CONSTRAINT "supplier_invoice_lines_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."supplier_invoice_lines" ADD CONSTRAINT "supplier_invoice_lines_supplier_invoice_id_supplier_invoices_id_fk" FOREIGN KEY ("supplier_invoice_id") REFERENCES "manufacturing"."supplier_invoices"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."supplier_invoice_lines" ADD CONSTRAINT "supplier_invoice_lines_purchase_order_line_id_purchase_order_lines_id_fk" FOREIGN KEY ("purchase_order_line_id") REFERENCES "manufacturing"."purchase_order_lines"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."supplier_invoice_lines" ADD CONSTRAINT "supplier_invoice_lines_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "manufacturing"."products"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."supplier_invoices" ADD CONSTRAINT "supplier_invoices_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."supplier_invoices" ADD CONSTRAINT "supplier_invoices_supplier_id_suppliers_id_fk" FOREIGN KEY ("supplier_id") REFERENCES "manufacturing"."suppliers"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."supplier_invoices" ADD CONSTRAINT "supplier_invoices_purchase_order_id_purchase_orders_id_fk" FOREIGN KEY ("purchase_order_id") REFERENCES "manufacturing"."purchase_orders"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."supplier_invoices" ADD CONSTRAINT "supplier_invoices_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."supplier_materials" ADD CONSTRAINT "supplier_materials_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."supplier_materials" ADD CONSTRAINT "supplier_materials_supplier_id_suppliers_id_fk" FOREIGN KEY ("supplier_id") REFERENCES "manufacturing"."suppliers"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."supplier_materials" ADD CONSTRAINT "supplier_materials_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "manufacturing"."products"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."supplier_materials" ADD CONSTRAINT "supplier_materials_variant_id_product_variants_id_fk" FOREIGN KEY ("variant_id") REFERENCES "manufacturing"."product_variants"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."supplier_materials" ADD CONSTRAINT "supplier_materials_purchase_unit_id_measurement_units_id_fk" FOREIGN KEY ("purchase_unit_id") REFERENCES "manufacturing"."measurement_units"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."supplier_pricing_agreements" ADD CONSTRAINT "supplier_pricing_agreements_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."supplier_pricing_agreements" ADD CONSTRAINT "supplier_pricing_agreements_supplier_id_suppliers_id_fk" FOREIGN KEY ("supplier_id") REFERENCES "manufacturing"."suppliers"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."supplier_pricing_agreements" ADD CONSTRAINT "supplier_pricing_agreements_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "manufacturing"."products"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."supplier_pricing_agreements" ADD CONSTRAINT "supplier_pricing_agreements_variant_id_product_variants_id_fk" FOREIGN KEY ("variant_id") REFERENCES "manufacturing"."product_variants"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."supplier_pricing_agreements" ADD CONSTRAINT "supplier_pricing_agreements_unit_id_measurement_units_id_fk" FOREIGN KEY ("unit_id") REFERENCES "manufacturing"."measurement_units"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."supplier_pricing_agreements" ADD CONSTRAINT "supplier_pricing_agreements_approved_by_users_id_fk" FOREIGN KEY ("approved_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."supplier_quotation_lines" ADD CONSTRAINT "supplier_quotation_lines_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."supplier_quotation_lines" ADD CONSTRAINT "supplier_quotation_lines_quotation_id_supplier_quotations_id_fk" FOREIGN KEY ("quotation_id") REFERENCES "manufacturing"."supplier_quotations"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."supplier_quotation_lines" ADD CONSTRAINT "supplier_quotation_lines_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "manufacturing"."products"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."supplier_quotation_lines" ADD CONSTRAINT "supplier_quotation_lines_variant_id_product_variants_id_fk" FOREIGN KEY ("variant_id") REFERENCES "manufacturing"."product_variants"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."supplier_quotation_lines" ADD CONSTRAINT "supplier_quotation_lines_unit_id_measurement_units_id_fk" FOREIGN KEY ("unit_id") REFERENCES "manufacturing"."measurement_units"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."supplier_quotation_lines" ADD CONSTRAINT "supplier_quotation_lines_tax_id_tax_masters_id_fk" FOREIGN KEY ("tax_id") REFERENCES "manufacturing"."tax_masters"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."supplier_quotations" ADD CONSTRAINT "supplier_quotations_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."supplier_quotations" ADD CONSTRAINT "supplier_quotations_rfq_id_purchase_rfqs_id_fk" FOREIGN KEY ("rfq_id") REFERENCES "manufacturing"."purchase_rfqs"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."supplier_quotations" ADD CONSTRAINT "supplier_quotations_supplier_id_suppliers_id_fk" FOREIGN KEY ("supplier_id") REFERENCES "manufacturing"."suppliers"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."supplier_quotations" ADD CONSTRAINT "supplier_quotations_selected_by_users_id_fk" FOREIGN KEY ("selected_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."supplier_quotations" ADD CONSTRAINT "supplier_quotations_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."suppliers" ADD CONSTRAINT "suppliers_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."suppliers" ADD CONSTRAINT "suppliers_approved_by_users_id_fk" FOREIGN KEY ("approved_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."suppliers" ADD CONSTRAINT "suppliers_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
CREATE INDEX "idx_manufacturing_grn_lines_grn" ON "manufacturing"."goods_receipt_lines" USING btree ("goods_receipt_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_goods_receipts_org_num" ON "manufacturing"."goods_receipts" USING btree ("organization_id","grn_number");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_goods_receipts_po" ON "manufacturing"."goods_receipts" USING btree ("purchase_order_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_invoice_receipt_alloc" ON "manufacturing"."invoice_receipt_allocations" USING btree ("supplier_invoice_id","goods_receipt_id");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_procurement_discrepancies_org_status" ON "manufacturing"."procurement_discrepancies" USING btree ("organization_id","status");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_po_lines_po" ON "manufacturing"."purchase_order_lines" USING btree ("purchase_order_id");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_po_revisions_po" ON "manufacturing"."purchase_order_revisions" USING btree ("purchase_order_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_purchase_orders_org_num" ON "manufacturing"."purchase_orders" USING btree ("organization_id","po_number");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_purchase_orders_org_status" ON "manufacturing"."purchase_orders" USING btree ("organization_id","status");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_purchase_orders_org_supplier" ON "manufacturing"."purchase_orders" USING btree ("organization_id","supplier_id");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_pr_lines_requisition" ON "manufacturing"."purchase_requisition_lines" USING btree ("requisition_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_purchase_requisitions_org_num" ON "manufacturing"."purchase_requisitions" USING btree ("organization_id","requisition_number");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_purchase_requisitions_org_status" ON "manufacturing"."purchase_requisitions" USING btree ("organization_id","status");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_purchase_return_lines_ret" ON "manufacturing"."purchase_return_lines" USING btree ("purchase_return_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_purchase_returns_org_num" ON "manufacturing"."purchase_returns" USING btree ("organization_id","return_number");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_purchase_returns_grn" ON "manufacturing"."purchase_returns" USING btree ("goods_receipt_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_rfq_suppliers_rfq_supplier" ON "manufacturing"."purchase_rfq_suppliers" USING btree ("rfq_id","supplier_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_purchase_rfqs_org_num" ON "manufacturing"."purchase_rfqs" USING btree ("organization_id","rfq_number");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_purchase_rfqs_org_status" ON "manufacturing"."purchase_rfqs" USING btree ("organization_id","status");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_supplier_addresses_supplier" ON "manufacturing"."supplier_addresses" USING btree ("supplier_id");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_supplier_contacts_supplier" ON "manufacturing"."supplier_contacts" USING btree ("supplier_id");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_supplier_invoice_lines_inv" ON "manufacturing"."supplier_invoice_lines" USING btree ("supplier_invoice_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_supplier_invoices_org_supplier_num" ON "manufacturing"."supplier_invoices" USING btree ("organization_id","supplier_id","supplier_invoice_number");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_supplier_invoices_po" ON "manufacturing"."supplier_invoices" USING btree ("purchase_order_id");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_supplier_materials_org_supplier" ON "manufacturing"."supplier_materials" USING btree ("organization_id","supplier_id");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_supplier_materials_org_product" ON "manufacturing"."supplier_materials" USING btree ("organization_id","product_id");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_supplier_pricing_org_supplier" ON "manufacturing"."supplier_pricing_agreements" USING btree ("organization_id","supplier_id");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_quotation_lines_quotation" ON "manufacturing"."supplier_quotation_lines" USING btree ("quotation_id");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_supplier_quotations_org_supplier" ON "manufacturing"."supplier_quotations" USING btree ("organization_id","supplier_id");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_supplier_quotations_rfq" ON "manufacturing"."supplier_quotations" USING btree ("rfq_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_suppliers_org_code" ON "manufacturing"."suppliers" USING btree ("organization_id","supplier_code");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_suppliers_org_status" ON "manufacturing"."suppliers" USING btree ("organization_id","status");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_suppliers_org_gstin" ON "manufacturing"."suppliers" USING btree ("organization_id","gstin");