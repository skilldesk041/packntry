CREATE TABLE "manufacturing"."bulk_import_batches" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"import_type" text NOT NULL,
	"file_name" text NOT NULL,
	"duplicate_policy" text DEFAULT 'skip' NOT NULL,
	"status" text DEFAULT 'validated' NOT NULL,
	"total_rows" integer DEFAULT 0 NOT NULL,
	"valid_rows" integer DEFAULT 0 NOT NULL,
	"imported_rows" integer DEFAULT 0 NOT NULL,
	"skipped_rows" integer DEFAULT 0 NOT NULL,
	"error_rows" integer DEFAULT 0 NOT NULL,
	"error_report" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"idempotency_key" text NOT NULL,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."employee_attendance_records" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"employee_id" uuid NOT NULL,
	"shift_id" uuid,
	"attendance_date" text NOT NULL,
	"status" text DEFAULT 'present' NOT NULL,
	"check_in_at" text,
	"check_out_at" text,
	"overtime_minutes" integer DEFAULT 0 NOT NULL,
	"correction_reason" text,
	"approval_status" text DEFAULT 'approved' NOT NULL,
	"approved_by" uuid,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_manufacturing_attendance_overtime_nonneg" CHECK ("manufacturing"."employee_attendance_records"."overtime_minutes" >= 0)
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."employee_shift_assignments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"employee_id" uuid NOT NULL,
	"shift_id" uuid NOT NULL,
	"effective_from" text NOT NULL,
	"effective_to" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."opening_balance_batches" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"batch_type" text NOT NULL,
	"effective_date" text NOT NULL,
	"status" text DEFAULT 'posted' NOT NULL,
	"record_count" integer DEFAULT 0 NOT NULL,
	"total_value" numeric(16, 2) DEFAULT '0.00' NOT NULL,
	"posted_journal_entry_id" uuid,
	"notes" text,
	"idempotency_key" text NOT NULL,
	"approved_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."staff_onboarding_progress" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"role_code" text NOT NULL,
	"dismissed" boolean DEFAULT false NOT NULL,
	"completed_steps" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"training_mode_acknowledged" boolean DEFAULT false NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "manufacturing"."bulk_import_batches" ADD CONSTRAINT "bulk_import_batches_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."bulk_import_batches" ADD CONSTRAINT "bulk_import_batches_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."employee_attendance_records" ADD CONSTRAINT "employee_attendance_records_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."employee_attendance_records" ADD CONSTRAINT "employee_attendance_records_employee_id_factory_employees_id_fk" FOREIGN KEY ("employee_id") REFERENCES "manufacturing"."factory_employees"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."employee_attendance_records" ADD CONSTRAINT "employee_attendance_records_shift_id_production_shifts_id_fk" FOREIGN KEY ("shift_id") REFERENCES "manufacturing"."production_shifts"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."employee_attendance_records" ADD CONSTRAINT "employee_attendance_records_approved_by_users_id_fk" FOREIGN KEY ("approved_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."employee_shift_assignments" ADD CONSTRAINT "employee_shift_assignments_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."employee_shift_assignments" ADD CONSTRAINT "employee_shift_assignments_employee_id_factory_employees_id_fk" FOREIGN KEY ("employee_id") REFERENCES "manufacturing"."factory_employees"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."employee_shift_assignments" ADD CONSTRAINT "employee_shift_assignments_shift_id_production_shifts_id_fk" FOREIGN KEY ("shift_id") REFERENCES "manufacturing"."production_shifts"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."opening_balance_batches" ADD CONSTRAINT "opening_balance_batches_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."opening_balance_batches" ADD CONSTRAINT "opening_balance_batches_approved_by_users_id_fk" FOREIGN KEY ("approved_by") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."staff_onboarding_progress" ADD CONSTRAINT "staff_onboarding_progress_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."staff_onboarding_progress" ADD CONSTRAINT "staff_onboarding_progress_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "platform"."users"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_bulk_import_idemp" ON "manufacturing"."bulk_import_batches" USING btree ("organization_id","idempotency_key");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_emp_attendance_date" ON "manufacturing"."employee_attendance_records" USING btree ("organization_id","employee_id","attendance_date");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_emp_shift_active" ON "manufacturing"."employee_shift_assignments" USING btree ("organization_id","employee_id","effective_from");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_opening_batch_idemp" ON "manufacturing"."opening_balance_batches" USING btree ("organization_id","batch_type","idempotency_key");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_staff_onboarding_user" ON "manufacturing"."staff_onboarding_progress" USING btree ("organization_id","user_id");