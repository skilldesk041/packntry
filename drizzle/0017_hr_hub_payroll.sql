CREATE TABLE IF NOT EXISTS "manufacturing"."hr_designations" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "organization_id" uuid NOT NULL REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade,
  "name" text NOT NULL,
  "code" text NOT NULL,
  "description" text,
  "is_active" boolean DEFAULT true NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "uq_hr_designations_org_code" ON "manufacturing"."hr_designations" ("organization_id", "code");
CREATE INDEX IF NOT EXISTS "idx_hr_designations_org" ON "manufacturing"."hr_designations" ("organization_id");

CREATE TABLE IF NOT EXISTS "manufacturing"."hr_shifts" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "organization_id" uuid NOT NULL REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade,
  "name" text NOT NULL,
  "start_time" text NOT NULL,
  "end_time" text NOT NULL,
  "break_minutes" integer DEFAULT 30 NOT NULL,
  "working_hours" numeric(5, 2) DEFAULT '8.00' NOT NULL,
  "grace_minutes" integer DEFAULT 15 NOT NULL,
  "weekly_off_day" text DEFAULT 'sunday' NOT NULL,
  "overtime_eligible" boolean DEFAULT true NOT NULL,
  "is_overnight" boolean DEFAULT false NOT NULL,
  "is_active" boolean DEFAULT true NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "uq_hr_shifts_org_name" ON "manufacturing"."hr_shifts" ("organization_id", "name");
CREATE INDEX IF NOT EXISTS "idx_hr_shifts_org" ON "manufacturing"."hr_shifts" ("organization_id");

CREATE TABLE IF NOT EXISTS "manufacturing"."hr_employee_details" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "organization_id" uuid NOT NULL REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade,
  "employee_id" uuid NOT NULL REFERENCES "manufacturing"."factory_employees"("id") ON DELETE cascade ON UPDATE cascade,
  "date_of_birth" date,
  "gender" text,
  "address" text,
  "emergency_contact_name" text,
  "emergency_contact_phone" text,
  "emergency_contact_relation" text,
  "employment_type" text DEFAULT 'permanent' NOT NULL,
  "work_location" text,
  "shift_id" uuid REFERENCES "manufacturing"."hr_shifts"("id") ON DELETE set null ON UPDATE cascade,
  "weekly_off_day" text DEFAULT 'sunday' NOT NULL,
  "probation_end_date" date,
  "contract_start_date" date,
  "contract_end_date" date,
  "salary_type" text DEFAULT 'monthly' NOT NULL,
  "base_salary" numeric(14, 2) DEFAULT '0.00' NOT NULL CHECK ("base_salary" >= 0),
  "allowances" numeric(14, 2) DEFAULT '0.00' NOT NULL CHECK ("allowances" >= 0),
  "overtime_eligible" boolean DEFAULT true NOT NULL,
  "overtime_rate_hourly" numeric(10, 2) DEFAULT '0.00' NOT NULL,
  "salary_effective_date" date,
  "bank_account_holder" text,
  "bank_name" text,
  "bank_account_number_masked" text,
  "bank_ifsc" text,
  "payment_preference" text DEFAULT 'bank_transfer' NOT NULL,
  "archived_at" timestamp with time zone,
  "exit_date" date,
  "exit_reason" text,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "uq_hr_employee_details_employee" ON "manufacturing"."hr_employee_details" ("employee_id");
CREATE INDEX IF NOT EXISTS "idx_hr_employee_details_org" ON "manufacturing"."hr_employee_details" ("organization_id");

CREATE TABLE IF NOT EXISTS "manufacturing"."hr_attendance_records" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "organization_id" uuid NOT NULL REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade,
  "employee_id" uuid NOT NULL REFERENCES "manufacturing"."factory_employees"("id") ON DELETE cascade ON UPDATE cascade,
  "work_date" date NOT NULL,
  "status" text DEFAULT 'not_marked' NOT NULL,
  "shift_id" uuid REFERENCES "manufacturing"."hr_shifts"("id") ON DELETE set null ON UPDATE cascade,
  "check_in_at" timestamp with time zone,
  "check_out_at" timestamp with time zone,
  "working_hours" numeric(5, 2) DEFAULT '0.00' NOT NULL,
  "overtime_hours" numeric(5, 2) DEFAULT '0.00' NOT NULL,
  "late_minutes" integer DEFAULT 0 NOT NULL,
  "early_departure_minutes" integer DEFAULT 0 NOT NULL,
  "remarks" text,
  "marked_by_user_id" uuid REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "uq_hr_attendance_org_emp_date" ON "manufacturing"."hr_attendance_records" ("organization_id", "employee_id", "work_date");
CREATE INDEX IF NOT EXISTS "idx_hr_attendance_org_date" ON "manufacturing"."hr_attendance_records" ("organization_id", "work_date");
CREATE INDEX IF NOT EXISTS "idx_hr_attendance_emp_date" ON "manufacturing"."hr_attendance_records" ("employee_id", "work_date");

CREATE TABLE IF NOT EXISTS "manufacturing"."hr_leave_types" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "organization_id" uuid NOT NULL REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade,
  "code" text NOT NULL,
  "name" text NOT NULL,
  "is_paid" boolean DEFAULT true NOT NULL,
  "annual_quota" numeric(5, 1) DEFAULT '12.0' NOT NULL,
  "is_active" boolean DEFAULT true NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "uq_hr_leave_types_org_code" ON "manufacturing"."hr_leave_types" ("organization_id", "code");

CREATE TABLE IF NOT EXISTS "manufacturing"."hr_leave_requests" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "organization_id" uuid NOT NULL REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade,
  "employee_id" uuid NOT NULL REFERENCES "manufacturing"."factory_employees"("id") ON DELETE cascade ON UPDATE cascade,
  "leave_type" text DEFAULT 'casual' NOT NULL,
  "is_paid" boolean DEFAULT true NOT NULL,
  "start_date" date NOT NULL,
  "end_date" date NOT NULL,
  "total_days" numeric(5, 1) DEFAULT '1.0' NOT NULL,
  "is_half_day" boolean DEFAULT false NOT NULL,
  "reason" text NOT NULL,
  "status" text DEFAULT 'pending' NOT NULL,
  "reviewed_by_user_id" uuid REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade,
  "review_remarks" text,
  "reviewed_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "idx_hr_leave_org_status" ON "manufacturing"."hr_leave_requests" ("organization_id", "status");
CREATE INDEX IF NOT EXISTS "idx_hr_leave_emp" ON "manufacturing"."hr_leave_requests" ("employee_id");

CREATE TABLE IF NOT EXISTS "manufacturing"."hr_holidays" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "organization_id" uuid NOT NULL REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade,
  "holiday_date" date NOT NULL,
  "name" text NOT NULL,
  "is_optional" boolean DEFAULT false NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "uq_hr_holidays_org_date" ON "manufacturing"."hr_holidays" ("organization_id", "holiday_date");

CREATE TABLE IF NOT EXISTS "manufacturing"."hr_payroll_runs" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "organization_id" uuid NOT NULL REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade,
  "period_month" text NOT NULL,
  "status" text DEFAULT 'draft' NOT NULL,
  "employee_count" integer DEFAULT 0 NOT NULL,
  "total_gross" numeric(16, 2) DEFAULT '0.00' NOT NULL,
  "total_deductions" numeric(16, 2) DEFAULT '0.00' NOT NULL,
  "total_advance_recovery" numeric(16, 2) DEFAULT '0.00' NOT NULL,
  "total_net_payable" numeric(16, 2) DEFAULT '0.00' NOT NULL,
  "total_paid" numeric(16, 2) DEFAULT '0.00' NOT NULL,
  "divisor_days" integer DEFAULT 26 NOT NULL,
  "approved_by_user_id" uuid REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade,
  "approved_at" timestamp with time zone,
  "finalized_at" timestamp with time zone,
  "created_by_user_id" uuid REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "uq_hr_payroll_runs_org_month" ON "manufacturing"."hr_payroll_runs" ("organization_id", "period_month");
CREATE INDEX IF NOT EXISTS "idx_hr_payroll_runs_org_status" ON "manufacturing"."hr_payroll_runs" ("organization_id", "status");

CREATE TABLE IF NOT EXISTS "manufacturing"."hr_payroll_items" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "organization_id" uuid NOT NULL REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade,
  "payroll_run_id" uuid NOT NULL REFERENCES "manufacturing"."hr_payroll_runs"("id") ON DELETE cascade ON UPDATE cascade,
  "employee_id" uuid NOT NULL REFERENCES "manufacturing"."factory_employees"("id") ON DELETE restrict ON UPDATE cascade,
  "period_month" text NOT NULL,
  "present_days" numeric(5, 1) DEFAULT '0.0' NOT NULL,
  "paid_leave_days" numeric(5, 1) DEFAULT '0.0' NOT NULL,
  "unpaid_leave_days" numeric(5, 1) DEFAULT '0.0' NOT NULL,
  "absent_days" numeric(5, 1) DEFAULT '0.0' NOT NULL,
  "overtime_hours" numeric(6, 2) DEFAULT '0.00' NOT NULL,
  "base_salary_snapshot" numeric(14, 2) DEFAULT '0.00' NOT NULL,
  "earned_base" numeric(14, 2) DEFAULT '0.00' NOT NULL,
  "allowances" numeric(14, 2) DEFAULT '0.00' NOT NULL,
  "overtime_earnings" numeric(14, 2) DEFAULT '0.00' NOT NULL,
  "rewards_amount" numeric(14, 2) DEFAULT '0.00' NOT NULL,
  "gross_earnings" numeric(14, 2) DEFAULT '0.00' NOT NULL,
  "statutory_deductions" numeric(14, 2) DEFAULT '0.00' NOT NULL,
  "advance_recovery" numeric(14, 2) DEFAULT '0.00' NOT NULL,
  "other_deductions" numeric(14, 2) DEFAULT '0.00' NOT NULL,
  "net_payable" numeric(14, 2) DEFAULT '0.00' NOT NULL,
  "paid_amount" numeric(14, 2) DEFAULT '0.00' NOT NULL,
  "payment_status" text DEFAULT 'unpaid' NOT NULL,
  "breakdown_json" jsonb DEFAULT '{}'::jsonb,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "uq_hr_payroll_items_org_emp_month" ON "manufacturing"."hr_payroll_items" ("organization_id", "employee_id", "period_month");
CREATE INDEX IF NOT EXISTS "idx_hr_payroll_items_run" ON "manufacturing"."hr_payroll_items" ("payroll_run_id");

CREATE TABLE IF NOT EXISTS "manufacturing"."hr_salary_payments" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "organization_id" uuid NOT NULL REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade,
  "payroll_item_id" uuid NOT NULL REFERENCES "manufacturing"."hr_payroll_items"("id") ON DELETE restrict ON UPDATE cascade,
  "employee_id" uuid NOT NULL REFERENCES "manufacturing"."factory_employees"("id") ON DELETE restrict ON UPDATE cascade,
  "amount" numeric(14, 2) NOT NULL CHECK ("amount" > 0),
  "payment_date" date NOT NULL,
  "payment_method" text DEFAULT 'bank_transfer' NOT NULL,
  "reference_number" text,
  "idempotency_key" text NOT NULL,
  "remarks" text,
  "recorded_by_user_id" uuid REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "uq_hr_salary_payments_idem" ON "manufacturing"."hr_salary_payments" ("organization_id", "idempotency_key");
CREATE INDEX IF NOT EXISTS "idx_hr_salary_payments_emp" ON "manufacturing"."hr_salary_payments" ("employee_id");

CREATE TABLE IF NOT EXISTS "manufacturing"."hr_advances" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "organization_id" uuid NOT NULL REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade,
  "employee_id" uuid NOT NULL REFERENCES "manufacturing"."factory_employees"("id") ON DELETE restrict ON UPDATE cascade,
  "requested_amount" numeric(14, 2) NOT NULL CHECK ("requested_amount" > 0),
  "approved_amount" numeric(14, 2) DEFAULT '0.00' NOT NULL,
  "disbursed_amount" numeric(14, 2) DEFAULT '0.00' NOT NULL,
  "recovered_amount" numeric(14, 2) DEFAULT '0.00' NOT NULL,
  "remaining_balance" numeric(14, 2) DEFAULT '0.00' NOT NULL CHECK ("remaining_balance" >= 0),
  "installment_amount" numeric(14, 2) DEFAULT '0.00' NOT NULL,
  "installment_count" integer DEFAULT 1 NOT NULL,
  "recovery_start_month" text,
  "reason" text NOT NULL,
  "payment_method" text DEFAULT 'bank_transfer' NOT NULL,
  "status" text DEFAULT 'requested' NOT NULL,
  "request_date" date NOT NULL,
  "approved_at" timestamp with time zone,
  "disbursed_at" timestamp with time zone,
  "reviewed_by_user_id" uuid REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade,
  "remarks" text,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "idx_hr_advances_org_status" ON "manufacturing"."hr_advances" ("organization_id", "status");
CREATE INDEX IF NOT EXISTS "idx_hr_advances_emp" ON "manufacturing"."hr_advances" ("employee_id");

CREATE TABLE IF NOT EXISTS "manufacturing"."hr_advance_repayments" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "organization_id" uuid NOT NULL REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade,
  "advance_id" uuid NOT NULL REFERENCES "manufacturing"."hr_advances"("id") ON DELETE restrict ON UPDATE cascade,
  "employee_id" uuid NOT NULL REFERENCES "manufacturing"."factory_employees"("id") ON DELETE restrict ON UPDATE cascade,
  "amount" numeric(14, 2) NOT NULL CHECK ("amount" > 0),
  "source" text DEFAULT 'manual' NOT NULL,
  "payroll_item_id" uuid REFERENCES "manufacturing"."hr_payroll_items"("id") ON DELETE set null ON UPDATE cascade,
  "repayment_date" date NOT NULL,
  "remarks" text,
  "recorded_by_user_id" uuid REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "idx_hr_advance_repayments_adv" ON "manufacturing"."hr_advance_repayments" ("advance_id");

CREATE TABLE IF NOT EXISTS "manufacturing"."hr_deductions" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "organization_id" uuid NOT NULL REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade,
  "employee_id" uuid NOT NULL REFERENCES "manufacturing"."factory_employees"("id") ON DELETE restrict ON UPDATE cascade,
  "category" text DEFAULT 'disciplinary_warning' NOT NULL,
  "is_monetary" boolean DEFAULT false NOT NULL,
  "amount" numeric(14, 2) DEFAULT '0.00' NOT NULL CHECK ("amount" >= 0),
  "incident_date" date NOT NULL,
  "description" text NOT NULL,
  "employee_explanation" text,
  "payroll_month" text,
  "status" text DEFAULT 'pending' NOT NULL,
  "approved_by_user_id" uuid REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade,
  "resolution_remarks" text,
  "reviewed_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "idx_hr_deductions_org_status" ON "manufacturing"."hr_deductions" ("organization_id", "status");
CREATE INDEX IF NOT EXISTS "idx_hr_deductions_emp" ON "manufacturing"."hr_deductions" ("employee_id");

CREATE TABLE IF NOT EXISTS "manufacturing"."hr_rewards" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "organization_id" uuid NOT NULL REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade,
  "employee_id" uuid NOT NULL REFERENCES "manufacturing"."factory_employees"("id") ON DELETE restrict ON UPDATE cascade,
  "category" text DEFAULT 'performance_bonus' NOT NULL,
  "amount" numeric(14, 2) DEFAULT '0.00' NOT NULL CHECK ("amount" >= 0),
  "reason" text NOT NULL,
  "achievement_date" date NOT NULL,
  "payout_mode" text DEFAULT 'include_in_payroll' NOT NULL,
  "payroll_month" text,
  "status" text DEFAULT 'pending' NOT NULL,
  "approved_by_user_id" uuid REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade,
  "reviewed_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "idx_hr_rewards_org_status" ON "manufacturing"."hr_rewards" ("organization_id", "status");
CREATE INDEX IF NOT EXISTS "idx_hr_rewards_emp" ON "manufacturing"."hr_rewards" ("employee_id");

CREATE TABLE IF NOT EXISTS "manufacturing"."hr_overtime_records" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "organization_id" uuid NOT NULL REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade,
  "employee_id" uuid NOT NULL REFERENCES "manufacturing"."factory_employees"("id") ON DELETE restrict ON UPDATE cascade,
  "overtime_date" date NOT NULL,
  "actual_hours" numeric(5, 2) NOT NULL,
  "approved_hours" numeric(5, 2) DEFAULT '0.00' NOT NULL,
  "hourly_rate" numeric(10, 2) DEFAULT '0.00' NOT NULL,
  "calculated_amount" numeric(14, 2) DEFAULT '0.00' NOT NULL,
  "payroll_month" text,
  "status" text DEFAULT 'pending' NOT NULL,
  "approved_by_user_id" uuid REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade,
  "remarks" text,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "idx_hr_overtime_org_status" ON "manufacturing"."hr_overtime_records" ("organization_id", "status");
CREATE INDEX IF NOT EXISTS "idx_hr_overtime_emp" ON "manufacturing"."hr_overtime_records" ("employee_id");

CREATE TABLE IF NOT EXISTS "manufacturing"."hr_employee_documents" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "organization_id" uuid NOT NULL REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade,
  "employee_id" uuid NOT NULL REFERENCES "manufacturing"."factory_employees"("id") ON DELETE cascade ON UPDATE cascade,
  "doc_type" text NOT NULL,
  "title" text NOT NULL,
  "document_url" text NOT NULL,
  "status" text DEFAULT 'pending' NOT NULL,
  "expiry_date" date,
  "verified_by_user_id" uuid REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade,
  "verified_at" timestamp with time zone,
  "remarks" text,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "idx_hr_docs_org_status" ON "manufacturing"."hr_employee_documents" ("organization_id", "status");
CREATE INDEX IF NOT EXISTS "idx_hr_docs_emp" ON "manufacturing"."hr_employee_documents" ("employee_id");

CREATE TABLE IF NOT EXISTS "manufacturing"."hr_performance_reviews" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "organization_id" uuid NOT NULL REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade,
  "employee_id" uuid NOT NULL REFERENCES "manufacturing"."factory_employees"("id") ON DELETE cascade ON UPDATE cascade,
  "review_period" text NOT NULL,
  "attendance_score" numeric(5, 2),
  "quality_notes" text,
  "supervisor_feedback" text NOT NULL,
  "reviewer_user_id" uuid REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "idx_hr_perf_org_emp" ON "manufacturing"."hr_performance_reviews" ("organization_id", "employee_id");

CREATE TABLE IF NOT EXISTS "manufacturing"."hr_financial_ledger" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "organization_id" uuid NOT NULL REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade,
  "employee_id" uuid NOT NULL REFERENCES "manufacturing"."factory_employees"("id") ON DELETE restrict ON UPDATE cascade,
  "account_type" text NOT NULL,
  "transaction_type" text NOT NULL,
  "reference_id" text,
  "description" text NOT NULL,
  "debit" numeric(14, 2) DEFAULT '0.00' NOT NULL,
  "credit" numeric(14, 2) DEFAULT '0.00' NOT NULL,
  "balance_after" numeric(14, 2) DEFAULT '0.00' NOT NULL,
  "transaction_date" date NOT NULL,
  "created_by_user_id" uuid REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "idx_hr_ledger_org_emp" ON "manufacturing"."hr_financial_ledger" ("organization_id", "employee_id");
CREATE INDEX IF NOT EXISTS "idx_hr_ledger_account" ON "manufacturing"."hr_financial_ledger" ("employee_id", "account_type");

CREATE TABLE IF NOT EXISTS "manufacturing"."hr_settings" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "organization_id" uuid NOT NULL REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade,
  "payroll_frequency" text DEFAULT 'monthly' NOT NULL,
  "salary_pay_day" integer DEFAULT 5 NOT NULL,
  "proration_divisor_days" integer DEFAULT 26 NOT NULL,
  "grace_period_minutes" integer DEFAULT 15 NOT NULL,
  "weekly_off_day" text DEFAULT 'sunday' NOT NULL,
  "monetary_deductions_enabled" boolean DEFAULT false NOT NULL,
  "overtime_multiplier" numeric(4, 2) DEFAULT '1.00' NOT NULL,
  "employee_code_prefix" text DEFAULT 'EMP' NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "uq_hr_settings_org" ON "manufacturing"."hr_settings" ("organization_id");
