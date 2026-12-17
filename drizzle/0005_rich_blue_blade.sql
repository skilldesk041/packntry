CREATE TABLE "manufacturing"."approval_decisions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"approval_request_id" uuid NOT NULL,
	"actor_employee_id" uuid NOT NULL,
	"decision" text NOT NULL,
	"reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."approval_policies" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"request_type" text NOT NULL,
	"required_permission" text NOT NULL,
	"require_independent_review" boolean DEFAULT true NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."approval_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"request_type" text NOT NULL,
	"entity_type" text NOT NULL,
	"entity_id" uuid,
	"requester_employee_id" uuid NOT NULL,
	"summary" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"submitted_at" timestamp with time zone DEFAULT now() NOT NULL,
	"decided_at" timestamp with time zone,
	"decided_by_employee_id" uuid,
	"decision_reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_manufacturing_approval_requests_status" CHECK ("manufacturing"."approval_requests"."status" IN ('draft', 'pending', 'approved', 'rejected', 'cancelled'))
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."factory_departments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"manager_employee_id" uuid,
	"status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_manufacturing_factory_departments_status" CHECK ("manufacturing"."factory_departments"."status" IN ('active', 'inactive', 'archived'))
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."factory_employees" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"membership_id" uuid NOT NULL,
	"employee_code" text NOT NULL,
	"full_name" text NOT NULL,
	"work_email" text NOT NULL,
	"contact_number" text,
	"designation" text,
	"department_id" uuid,
	"reporting_manager_id" uuid,
	"joining_date" date,
	"employment_status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_manufacturing_factory_employees_status" CHECK ("manufacturing"."factory_employees"."employment_status" IN ('invited', 'active', 'on_leave', 'suspended', 'resigned', 'terminated')),
	CONSTRAINT "chk_manufacturing_factory_employees_no_self_manager" CHECK ("manufacturing"."factory_employees"."reporting_manager_id" IS NULL OR "manufacturing"."factory_employees"."reporting_manager_id" <> "manufacturing"."factory_employees"."id")
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."factory_profiles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"factory_name" text NOT NULL,
	"legal_business_name" text,
	"contact_email" text,
	"contact_phone" text,
	"address" text,
	"gstin" text,
	"pan" text,
	"employee_code_prefix" text DEFAULT 'EMP' NOT NULL,
	"next_employee_seq" integer DEFAULT 1 NOT NULL,
	"currency" text DEFAULT 'INR' NOT NULL,
	"timezone" text DEFAULT 'Asia/Kolkata' NOT NULL,
	"locale" text DEFAULT 'en-IN' NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_manufacturing_factory_profiles_status" CHECK ("manufacturing"."factory_profiles"."status" IN ('active', 'suspended')),
	CONSTRAINT "chk_manufacturing_factory_profiles_seq" CHECK ("manufacturing"."factory_profiles"."next_employee_seq" >= 1)
);
--> statement-breakpoint
ALTER TABLE "manufacturing"."approval_decisions" ADD CONSTRAINT "approval_decisions_approval_request_id_approval_requests_id_fk" FOREIGN KEY ("approval_request_id") REFERENCES "manufacturing"."approval_requests"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."approval_decisions" ADD CONSTRAINT "approval_decisions_actor_employee_id_factory_employees_id_fk" FOREIGN KEY ("actor_employee_id") REFERENCES "manufacturing"."factory_employees"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."approval_policies" ADD CONSTRAINT "approval_policies_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."approval_requests" ADD CONSTRAINT "approval_requests_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."approval_requests" ADD CONSTRAINT "approval_requests_requester_employee_id_factory_employees_id_fk" FOREIGN KEY ("requester_employee_id") REFERENCES "manufacturing"."factory_employees"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."approval_requests" ADD CONSTRAINT "approval_requests_decided_by_employee_id_factory_employees_id_fk" FOREIGN KEY ("decided_by_employee_id") REFERENCES "manufacturing"."factory_employees"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."factory_departments" ADD CONSTRAINT "factory_departments_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."factory_employees" ADD CONSTRAINT "factory_employees_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."factory_employees" ADD CONSTRAINT "factory_employees_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "platform"."users"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."factory_employees" ADD CONSTRAINT "factory_employees_membership_id_organization_memberships_id_fk" FOREIGN KEY ("membership_id") REFERENCES "platform"."organization_memberships"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."factory_employees" ADD CONSTRAINT "factory_employees_department_id_factory_departments_id_fk" FOREIGN KEY ("department_id") REFERENCES "manufacturing"."factory_departments"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."factory_profiles" ADD CONSTRAINT "factory_profiles_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_approval_policies_org_type" ON "manufacturing"."approval_policies" USING btree ("organization_id","request_type");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_approval_requests_org_status" ON "manufacturing"."approval_requests" USING btree ("organization_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_factory_departments_org_code" ON "manufacturing"."factory_departments" USING btree ("organization_id","code");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_factory_employees_org_code" ON "manufacturing"."factory_employees" USING btree ("organization_id","employee_code");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_factory_employees_org_user" ON "manufacturing"."factory_employees" USING btree ("organization_id","user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_factory_employees_membership" ON "manufacturing"."factory_employees" USING btree ("membership_id");--> statement-breakpoint
CREATE INDEX "idx_manufacturing_factory_employees_dept" ON "manufacturing"."factory_employees" USING btree ("department_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_manufacturing_factory_profiles_org" ON "manufacturing"."factory_profiles" USING btree ("organization_id");