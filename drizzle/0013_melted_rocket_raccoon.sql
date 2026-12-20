CREATE TABLE "manufacturing"."bank_reconciliations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"account_id" uuid NOT NULL,
	"statement_date" text NOT NULL,
	"statement_balance" numeric(16, 2) NOT NULL,
	"reconciled_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."cod_remittances" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"cod_collection_id" uuid NOT NULL,
	"remitted_amount" numeric(16, 2) NOT NULL,
	"bank_reference" text NOT NULL,
	"idempotency_key" text NOT NULL,
	"remitted_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."commission_records" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"source_order_number" text NOT NULL,
	"eligible_base_amount" numeric(16, 2) NOT NULL,
	"commission_rate_percent" numeric(5, 2) NOT NULL,
	"commission_amount" numeric(16, 2) NOT NULL,
	"seller_of_record" text DEFAULT 'manufacturer' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."commission_rules" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"name" text NOT NULL,
	"commission_type" text DEFAULT 'percentage' NOT NULL,
	"rate_value" numeric(10, 2) NOT NULL,
	"calculation_basis" text DEFAULT 'tax_exclusive_product_value' NOT NULL,
	"effective_from" text NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."credit_notes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"invoice_id" uuid,
	"credit_note_number" text NOT NULL,
	"amount" numeric(16, 2) NOT NULL,
	"reason" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."customer_receivables" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"customer_id" uuid,
	"invoice_id" uuid,
	"total_amount" numeric(16, 2) NOT NULL,
	"received_amount" numeric(16, 2) DEFAULT '0' NOT NULL,
	"outstanding_amount" numeric(16, 2) NOT NULL,
	"due_date" text,
	"status" text DEFAULT 'open' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."debit_notes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"debit_note_number" text NOT NULL,
	"amount" numeric(16, 2) NOT NULL,
	"reason" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."expense_records" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"expense_number" text NOT NULL,
	"category" text NOT NULL,
	"amount" numeric(16, 2) NOT NULL,
	"expense_date" text NOT NULL,
	"payment_method" text DEFAULT 'bank' NOT NULL,
	"description" text NOT NULL,
	"status" text DEFAULT 'approved' NOT NULL,
	"idempotency_key" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."financial_accounts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"account_code" text NOT NULL,
	"name" text NOT NULL,
	"category" text NOT NULL,
	"sub_type" text DEFAULT 'general' NOT NULL,
	"current_balance" numeric(16, 2) DEFAULT '0' NOT NULL,
	"is_system" boolean DEFAULT false NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."financial_audit_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"event_type" text NOT NULL,
	"entity_id" text NOT NULL,
	"actor_user_id" uuid,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."financial_periods" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"period_code" text NOT NULL,
	"fiscal_year" text NOT NULL,
	"start_date" text NOT NULL,
	"end_date" text NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"closed_by" uuid,
	"reopen_reason" text,
	"closed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."gateway_settlements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"payment_transaction_id" uuid NOT NULL,
	"gateway_settlement_ref" text NOT NULL,
	"gross_amount" numeric(16, 2) NOT NULL,
	"deductions_amount" numeric(14, 2) DEFAULT '0' NOT NULL,
	"net_settled_amount" numeric(16, 2) NOT NULL,
	"settled_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."invoice_lines" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"invoice_id" uuid NOT NULL,
	"description" text NOT NULL,
	"hsn_sac_code" text,
	"quantity" numeric(18, 4) NOT NULL,
	"unit_price" numeric(14, 2) NOT NULL,
	"discount_amount" numeric(14, 2) DEFAULT '0' NOT NULL,
	"taxable_value" numeric(16, 2) NOT NULL,
	"gst_rate_percent" numeric(5, 2) NOT NULL,
	"cgst_amount" numeric(14, 2) DEFAULT '0' NOT NULL,
	"sgst_amount" numeric(14, 2) DEFAULT '0' NOT NULL,
	"igst_amount" numeric(14, 2) DEFAULT '0' NOT NULL,
	"line_total" numeric(16, 2) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."invoices" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"customer_id" uuid,
	"invoice_number" text NOT NULL,
	"invoice_type" text DEFAULT 'tax_invoice' NOT NULL,
	"invoice_date" text NOT NULL,
	"source_order_number" text NOT NULL,
	"seller_legal_name" text NOT NULL,
	"seller_gstin" text NOT NULL,
	"seller_state_code" text NOT NULL,
	"buyer_name" text NOT NULL,
	"buyer_gstin" text,
	"place_of_supply_state_code" text NOT NULL,
	"is_inter_state" boolean DEFAULT false NOT NULL,
	"taxable_value" numeric(16, 2) NOT NULL,
	"cgst_amount" numeric(16, 2) DEFAULT '0' NOT NULL,
	"sgst_amount" numeric(16, 2) DEFAULT '0' NOT NULL,
	"igst_amount" numeric(16, 2) DEFAULT '0' NOT NULL,
	"shipping_charge" numeric(14, 2) DEFAULT '0' NOT NULL,
	"total_amount" numeric(16, 2) NOT NULL,
	"paid_amount" numeric(16, 2) DEFAULT '0' NOT NULL,
	"status" text DEFAULT 'issued' NOT NULL,
	"idempotency_key" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."journal_entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"period_id" uuid,
	"entry_number" text NOT NULL,
	"posting_date" text NOT NULL,
	"source_module" text DEFAULT 'manual' NOT NULL,
	"source_record_id" text,
	"narration" text NOT NULL,
	"total_debit" numeric(16, 2) NOT NULL,
	"total_credit" numeric(16, 2) NOT NULL,
	"reversed_entry_id" uuid,
	"status" text DEFAULT 'posted' NOT NULL,
	"idempotency_key" text NOT NULL,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_manufacturing_journal_balanced" CHECK ("manufacturing"."journal_entries"."total_debit" = "manufacturing"."journal_entries"."total_credit")
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."journal_entry_lines" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"journal_entry_id" uuid NOT NULL,
	"account_id" uuid NOT NULL,
	"debit_amount" numeric(16, 2) DEFAULT '0' NOT NULL,
	"credit_amount" numeric(16, 2) DEFAULT '0' NOT NULL,
	"description" text
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."manufacturer_settlements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"settlement_number" text NOT NULL,
	"cycle_type" text DEFAULT 'weekly' NOT NULL,
	"period_start_date" text NOT NULL,
	"period_end_date" text NOT NULL,
	"gross_eligible_amount" numeric(16, 2) NOT NULL,
	"commission_deduction" numeric(16, 2) DEFAULT '0' NOT NULL,
	"refund_deduction" numeric(16, 2) DEFAULT '0' NOT NULL,
	"expense_adjustment" numeric(16, 2) DEFAULT '0' NOT NULL,
	"net_payable_amount" numeric(16, 2) NOT NULL,
	"status" text DEFAULT 'draft_statement' NOT NULL,
	"payout_reference" text,
	"approved_by" uuid,
	"idempotency_key" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."payment_transactions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"payment_number" text NOT NULL,
	"gateway" text DEFAULT 'razorpay' NOT NULL,
	"gateway_payment_id" text,
	"gateway_order_id" text,
	"source_order_number" text NOT NULL,
	"amount" numeric(16, 2) NOT NULL,
	"gateway_fee" numeric(14, 2) DEFAULT '0' NOT NULL,
	"gateway_tax" numeric(14, 2) DEFAULT '0' NOT NULL,
	"status" text DEFAULT 'captured' NOT NULL,
	"settlement_status" text DEFAULT 'pending_settlement' NOT NULL,
	"idempotency_key" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."refund_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"payment_transaction_id" uuid NOT NULL,
	"refund_number" text NOT NULL,
	"refund_amount" numeric(16, 2) NOT NULL,
	"reason" text NOT NULL,
	"status" text DEFAULT 'completed' NOT NULL,
	"approved_by" uuid,
	"idempotency_key" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."settlement_lines" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"settlement_id" uuid NOT NULL,
	"source_order_number" text NOT NULL,
	"order_amount" numeric(16, 2) NOT NULL,
	"commission_amount" numeric(16, 2) NOT NULL,
	"net_amount" numeric(16, 2) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."supplier_payables" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"supplier_id" uuid,
	"bill_reference" text NOT NULL,
	"total_amount" numeric(16, 2) NOT NULL,
	"paid_amount" numeric(16, 2) DEFAULT '0' NOT NULL,
	"outstanding_amount" numeric(16, 2) NOT NULL,
	"due_date" text,
	"status" text DEFAULT 'open' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."tax_configurations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"legal_name" text NOT NULL,
	"gstin" text NOT NULL,
	"state_code" text NOT NULL,
	"registered_address" text NOT NULL,
	"default_gst_rate_percent" numeric(5, 2) DEFAULT '18.00' NOT NULL,
	"effective_from" text NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "manufacturing"."factory_profiles" ADD COLUMN "next_journal_seq" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "manufacturing"."factory_profiles" ADD COLUMN "next_invoice_seq" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "manufacturing"."factory_profiles" ADD COLUMN "next_credit_note_seq" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "manufacturing"."factory_profiles" ADD COLUMN "next_expense_seq" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "manufacturing"."factory_profiles" ADD COLUMN "next_settlement_seq" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "manufacturing"."factory_profiles" ADD COLUMN "next_payment_seq" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "manufacturing"."factory_profiles" ADD COLUMN "next_refund_seq" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "manufacturing"."bank_reconciliations" ADD CONSTRAINT "bank_reconciliations_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."bank_reconciliations" ADD CONSTRAINT "bank_reconciliations_account_id_financial_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "manufacturing"."financial_accounts"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."bank_reconciliations" ADD CONSTRAINT "bank_reconciliations_reconciled_by_users_id_fk" FOREIGN KEY ("reconciled_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."cod_remittances" ADD CONSTRAINT "cod_remittances_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."cod_remittances" ADD CONSTRAINT "cod_remittances_cod_collection_id_cod_collections_id_fk" FOREIGN KEY ("cod_collection_id") REFERENCES "manufacturing"."cod_collections"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."commission_records" ADD CONSTRAINT "commission_records_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."commission_rules" ADD CONSTRAINT "commission_rules_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."credit_notes" ADD CONSTRAINT "credit_notes_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."credit_notes" ADD CONSTRAINT "credit_notes_invoice_id_invoices_id_fk" FOREIGN KEY ("invoice_id") REFERENCES "manufacturing"."invoices"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."customer_receivables" ADD CONSTRAINT "customer_receivables_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."customer_receivables" ADD CONSTRAINT "customer_receivables_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "manufacturing"."customers"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."customer_receivables" ADD CONSTRAINT "customer_receivables_invoice_id_invoices_id_fk" FOREIGN KEY ("invoice_id") REFERENCES "manufacturing"."invoices"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."debit_notes" ADD CONSTRAINT "debit_notes_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."expense_records" ADD CONSTRAINT "expense_records_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."financial_accounts" ADD CONSTRAINT "financial_accounts_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."financial_audit_events" ADD CONSTRAINT "financial_audit_events_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."financial_audit_events" ADD CONSTRAINT "financial_audit_events_actor_user_id_users_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."financial_periods" ADD CONSTRAINT "financial_periods_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."financial_periods" ADD CONSTRAINT "financial_periods_closed_by_users_id_fk" FOREIGN KEY ("closed_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."gateway_settlements" ADD CONSTRAINT "gateway_settlements_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."gateway_settlements" ADD CONSTRAINT "gateway_settlements_payment_transaction_id_payment_transactions_id_fk" FOREIGN KEY ("payment_transaction_id") REFERENCES "manufacturing"."payment_transactions"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."invoice_lines" ADD CONSTRAINT "invoice_lines_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."invoice_lines" ADD CONSTRAINT "invoice_lines_invoice_id_invoices_id_fk" FOREIGN KEY ("invoice_id") REFERENCES "manufacturing"."invoices"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."invoices" ADD CONSTRAINT "invoices_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."invoices" ADD CONSTRAINT "invoices_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "manufacturing"."customers"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."journal_entries" ADD CONSTRAINT "journal_entries_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."journal_entries" ADD CONSTRAINT "journal_entries_period_id_financial_periods_id_fk" FOREIGN KEY ("period_id") REFERENCES "manufacturing"."financial_periods"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."journal_entries" ADD CONSTRAINT "journal_entries_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."journal_entry_lines" ADD CONSTRAINT "journal_entry_lines_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."journal_entry_lines" ADD CONSTRAINT "journal_entry_lines_journal_entry_id_journal_entries_id_fk" FOREIGN KEY ("journal_entry_id") REFERENCES "manufacturing"."journal_entries"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."journal_entry_lines" ADD CONSTRAINT "journal_entry_lines_account_id_financial_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "manufacturing"."financial_accounts"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."manufacturer_settlements" ADD CONSTRAINT "manufacturer_settlements_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."manufacturer_settlements" ADD CONSTRAINT "manufacturer_settlements_approved_by_users_id_fk" FOREIGN KEY ("approved_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."payment_transactions" ADD CONSTRAINT "payment_transactions_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."refund_requests" ADD CONSTRAINT "refund_requests_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."refund_requests" ADD CONSTRAINT "refund_requests_payment_transaction_id_payment_transactions_id_fk" FOREIGN KEY ("payment_transaction_id") REFERENCES "manufacturing"."payment_transactions"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."refund_requests" ADD CONSTRAINT "refund_requests_approved_by_users_id_fk" FOREIGN KEY ("approved_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."settlement_lines" ADD CONSTRAINT "settlement_lines_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."settlement_lines" ADD CONSTRAINT "settlement_lines_settlement_id_manufacturer_settlements_id_fk" FOREIGN KEY ("settlement_id") REFERENCES "manufacturing"."manufacturer_settlements"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."supplier_payables" ADD CONSTRAINT "supplier_payables_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."supplier_payables" ADD CONSTRAINT "supplier_payables_supplier_id_suppliers_id_fk" FOREIGN KEY ("supplier_id") REFERENCES "manufacturing"."suppliers"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."tax_configurations" ADD CONSTRAINT "tax_configurations_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_cod_remittances_col" ON "manufacturing"."cod_remittances" USING btree ("cod_collection_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_cod_remittances_idemp" ON "manufacturing"."cod_remittances" USING btree ("organization_id","idempotency_key");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_credit_notes_org_num" ON "manufacturing"."credit_notes" USING btree ("organization_id","credit_note_number");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_expenses_org_idemp" ON "manufacturing"."expense_records" USING btree ("organization_id","idempotency_key");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_fin_accounts_org_code" ON "manufacturing"."financial_accounts" USING btree ("organization_id","account_code");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_fin_periods_org_code" ON "manufacturing"."financial_periods" USING btree ("organization_id","period_code");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_invoice_lines_inv" ON "manufacturing"."invoice_lines" USING btree ("invoice_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_invoices_org_num" ON "manufacturing"."invoices" USING btree ("organization_id","invoice_number");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_invoices_org_idemp" ON "manufacturing"."invoices" USING btree ("organization_id","idempotency_key");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_journal_entries_org_num" ON "manufacturing"."journal_entries" USING btree ("organization_id","entry_number");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_journal_entries_org_idemp" ON "manufacturing"."journal_entries" USING btree ("organization_id","idempotency_key");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_journal_lines_entry" ON "manufacturing"."journal_entry_lines" USING btree ("journal_entry_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_settlements_org_num" ON "manufacturing"."manufacturer_settlements" USING btree ("organization_id","settlement_number");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_settlements_org_idemp" ON "manufacturing"."manufacturer_settlements" USING btree ("organization_id","idempotency_key");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_payments_org_idemp" ON "manufacturing"."payment_transactions" USING btree ("organization_id","idempotency_key");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_refunds_org_idemp" ON "manufacturing"."refund_requests" USING btree ("organization_id","idempotency_key");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_settlement_lines_order" ON "manufacturing"."settlement_lines" USING btree ("organization_id","source_order_number");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_tax_configs_org" ON "manufacturing"."tax_configurations" USING btree ("organization_id");