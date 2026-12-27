CREATE TABLE IF NOT EXISTS "manufacturing"."factory_settings_store" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "organization_id" uuid NOT NULL REFERENCES "platform"."organizations"("id") ON DELETE restrict ON UPDATE cascade,
  "domain" text NOT NULL,
  "config_json" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "version" integer DEFAULT 1 NOT NULL,
  "updated_by_user_id" uuid REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "uq_factory_settings_store_org_domain" ON "manufacturing"."factory_settings_store" ("organization_id", "domain");
CREATE INDEX IF NOT EXISTS "idx_factory_settings_store_org" ON "manufacturing"."factory_settings_store" ("organization_id");
