CREATE SCHEMA "audit";
--> statement-breakpoint
CREATE SCHEMA "manufacturing";
--> statement-breakpoint
CREATE SCHEMA "platform";
--> statement-breakpoint
CREATE SCHEMA "saas";
--> statement-breakpoint
CREATE TABLE "platform"."organization_memberships" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"status" text DEFAULT 'invited' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_platform_org_memberships_status" CHECK ("platform"."organization_memberships"."status" IN ('invited', 'active', 'suspended', 'removed'))
);
--> statement-breakpoint
CREATE TABLE "platform"."organizations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"organization_type" text NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_platform_organizations_type" CHECK ("platform"."organizations"."organization_type" IN ('packntry_internal', 'customer_business', 'saas_workspace')),
	CONSTRAINT "chk_platform_organizations_status" CHECK ("platform"."organizations"."status" IN ('active', 'suspended', 'archived')),
	CONSTRAINT "chk_platform_organizations_slug_format" CHECK ("platform"."organizations"."slug" = lower(btrim("platform"."organizations"."slug")) AND "platform"."organizations"."slug" <> '')
);
--> statement-breakpoint
CREATE TABLE "platform"."users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"email_normalized" text NOT NULL,
	"display_name" text,
	"status" text DEFAULT 'pending' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_platform_users_status" CHECK ("platform"."users"."status" IN ('pending', 'active', 'suspended', 'deactivated')),
	CONSTRAINT "chk_platform_users_email_normalized" CHECK ("platform"."users"."email_normalized" = lower(btrim("platform"."users"."email")) AND "platform"."users"."email_normalized" <> '')
);
--> statement-breakpoint
ALTER TABLE "platform"."organization_memberships" ADD CONSTRAINT "organization_memberships_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "platform"."organization_memberships" ADD CONSTRAINT "organization_memberships_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "platform"."users"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
CREATE UNIQUE INDEX "uq_platform_org_memberships_org_user" ON "platform"."organization_memberships" USING btree ("organization_id","user_id");--> statement-breakpoint
CREATE INDEX "idx_platform_org_memberships_user_id" ON "platform"."organization_memberships" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_platform_organizations_slug" ON "platform"."organizations" USING btree ("slug");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_platform_users_email_normalized" ON "platform"."users" USING btree ("email_normalized");