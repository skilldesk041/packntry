CREATE OR REPLACE FUNCTION "platform"."set_updated_at"()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW."updated_at" = now();
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "trg_platform_users_updated_at"
BEFORE UPDATE ON "platform"."users"
FOR EACH ROW
EXECUTE FUNCTION "platform"."set_updated_at"();
--> statement-breakpoint
CREATE TRIGGER "trg_platform_organizations_updated_at"
BEFORE UPDATE ON "platform"."organizations"
FOR EACH ROW
EXECUTE FUNCTION "platform"."set_updated_at"();
--> statement-breakpoint
CREATE TRIGGER "trg_platform_organization_memberships_updated_at"
BEFORE UPDATE ON "platform"."organization_memberships"
FOR EACH ROW
EXECUTE FUNCTION "platform"."set_updated_at"();
