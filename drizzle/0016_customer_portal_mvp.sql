CREATE TABLE "manufacturing"."marketplace_cart_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"public_product_id" uuid NOT NULL,
	"variant_label" text DEFAULT '' NOT NULL,
	"quantity" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_mkt_cart_qty_positive" CHECK ("manufacturing"."marketplace_cart_items"."quantity" > 0 AND "manufacturing"."marketplace_cart_items"."quantity" <= 10000)
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."marketplace_customer_profiles" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"full_name" text,
	"phone" text,
	"business_name" text,
	"gstin" text,
	"customer_type" text DEFAULT 'retail' NOT NULL,
	"email_notifications" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_mkt_customer_profile_type" CHECK ("manufacturing"."marketplace_customer_profiles"."customer_type" IN ('retail', 'business', 'distributor'))
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."marketplace_notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"title" text NOT NULL,
	"message" text NOT NULL,
	"type" text DEFAULT 'order' NOT NULL,
	"link_href" text,
	"is_read" boolean DEFAULT false NOT NULL,
	"read_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."marketplace_order_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_id" uuid NOT NULL,
	"status" text NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"actor_user_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."marketplace_order_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_id" uuid NOT NULL,
	"organization_id" uuid,
	"public_product_id" uuid,
	"product_name_snapshot" text NOT NULL,
	"product_slug_snapshot" text NOT NULL,
	"variant_label" text DEFAULT '' NOT NULL,
	"unit_price_snapshot" numeric(14, 2) NOT NULL,
	"quantity" integer NOT NULL,
	"line_total" numeric(14, 2) NOT NULL,
	"fulfillment_status" text DEFAULT 'pending' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."marketplace_orders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_number" text NOT NULL,
	"user_id" uuid NOT NULL,
	"status" text DEFAULT 'payment_pending' NOT NULL,
	"payment_status" text DEFAULT 'pending' NOT NULL,
	"payment_method" text DEFAULT 'razorpay' NOT NULL,
	"razorpay_order_id" text,
	"razorpay_payment_id" text,
	"subtotal_amount" numeric(14, 2) NOT NULL,
	"tax_amount" numeric(14, 2) DEFAULT '0.00' NOT NULL,
	"shipping_amount" numeric(14, 2) DEFAULT '0.00' NOT NULL,
	"total_amount" numeric(14, 2) NOT NULL,
	"shipping_address_snapshot" jsonb NOT NULL,
	"notes" text,
	"idempotency_key" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_mkt_orders_status" CHECK ("manufacturing"."marketplace_orders"."status" IN ('payment_pending', 'placed', 'confirmed', 'processing', 'packed', 'dispatched', 'out_for_delivery', 'delivered', 'cancelled', 'return_requested', 'returned', 'refunded')),
	CONSTRAINT "chk_mkt_orders_payment_status" CHECK ("manufacturing"."marketplace_orders"."payment_status" IN ('pending', 'captured', 'failed', 'refunded', 'cod_pending'))
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."marketplace_return_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"return_number" text NOT NULL,
	"user_id" uuid NOT NULL,
	"order_id" uuid NOT NULL,
	"reason" text NOT NULL,
	"details" text,
	"status" text DEFAULT 'requested' NOT NULL,
	"refund_amount" numeric(14, 2),
	"admin_notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_mkt_return_request_status" CHECK ("manufacturing"."marketplace_return_requests"."status" IN ('requested', 'under_review', 'approved', 'rejected', 'refunded'))
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."marketplace_saved_addresses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"label" text DEFAULT 'Home' NOT NULL,
	"recipient_name" text NOT NULL,
	"phone" text NOT NULL,
	"address_line_1" text NOT NULL,
	"address_line_2" text,
	"landmark" text,
	"city" text NOT NULL,
	"district" text,
	"state" text NOT NULL,
	"pincode" text NOT NULL,
	"is_default" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."marketplace_support_messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"ticket_id" uuid NOT NULL,
	"sender_user_id" uuid,
	"sender_role" text DEFAULT 'customer' NOT NULL,
	"body" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."marketplace_support_tickets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"ticket_number" text NOT NULL,
	"user_id" uuid NOT NULL,
	"order_id" uuid,
	"subject" text NOT NULL,
	"description" text NOT NULL,
	"category" text DEFAULT 'order' NOT NULL,
	"priority" text DEFAULT 'normal' NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_mkt_support_ticket_status" CHECK ("manufacturing"."marketplace_support_tickets"."status" IN ('open', 'in_progress', 'resolved', 'closed'))
);
--> statement-breakpoint
CREATE TABLE "manufacturing"."marketplace_wishlist_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"public_product_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "manufacturing"."marketplace_cart_items" ADD CONSTRAINT "marketplace_cart_items_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "platform"."users"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."marketplace_cart_items" ADD CONSTRAINT "marketplace_cart_items_public_product_id_public_products_id_fk" FOREIGN KEY ("public_product_id") REFERENCES "manufacturing"."public_products"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."marketplace_customer_profiles" ADD CONSTRAINT "marketplace_customer_profiles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "platform"."users"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."marketplace_notifications" ADD CONSTRAINT "marketplace_notifications_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "platform"."users"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."marketplace_order_events" ADD CONSTRAINT "marketplace_order_events_order_id_marketplace_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "manufacturing"."marketplace_orders"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."marketplace_order_events" ADD CONSTRAINT "marketplace_order_events_actor_user_id_users_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."marketplace_order_items" ADD CONSTRAINT "marketplace_order_items_order_id_marketplace_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "manufacturing"."marketplace_orders"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."marketplace_order_items" ADD CONSTRAINT "marketplace_order_items_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "platform"."organizations"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."marketplace_order_items" ADD CONSTRAINT "marketplace_order_items_public_product_id_public_products_id_fk" FOREIGN KEY ("public_product_id") REFERENCES "manufacturing"."public_products"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."marketplace_orders" ADD CONSTRAINT "marketplace_orders_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "platform"."users"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."marketplace_return_requests" ADD CONSTRAINT "marketplace_return_requests_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "platform"."users"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."marketplace_return_requests" ADD CONSTRAINT "marketplace_return_requests_order_id_marketplace_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "manufacturing"."marketplace_orders"("id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."marketplace_saved_addresses" ADD CONSTRAINT "marketplace_saved_addresses_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "platform"."users"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."marketplace_support_messages" ADD CONSTRAINT "marketplace_support_messages_ticket_id_marketplace_support_tickets_id_fk" FOREIGN KEY ("ticket_id") REFERENCES "manufacturing"."marketplace_support_tickets"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."marketplace_support_messages" ADD CONSTRAINT "marketplace_support_messages_sender_user_id_users_id_fk" FOREIGN KEY ("sender_user_id") REFERENCES "platform"."users"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."marketplace_support_tickets" ADD CONSTRAINT "marketplace_support_tickets_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "platform"."users"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."marketplace_support_tickets" ADD CONSTRAINT "marketplace_support_tickets_order_id_marketplace_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "manufacturing"."marketplace_orders"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."marketplace_wishlist_items" ADD CONSTRAINT "marketplace_wishlist_items_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "platform"."users"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "manufacturing"."marketplace_wishlist_items" ADD CONSTRAINT "marketplace_wishlist_items_public_product_id_public_products_id_fk" FOREIGN KEY ("public_product_id") REFERENCES "manufacturing"."public_products"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
CREATE UNIQUE INDEX "uq_mkt_cart_user_product_variant" ON "manufacturing"."marketplace_cart_items" USING btree ("user_id","public_product_id","variant_label");--> statement-breakpoint
CREATE INDEX "idx_mkt_cart_user" ON "manufacturing"."marketplace_cart_items" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_mkt_notifications_user_read" ON "manufacturing"."marketplace_notifications" USING btree ("user_id","is_read","created_at");--> statement-breakpoint
CREATE INDEX "idx_mkt_order_events_order_created" ON "manufacturing"."marketplace_order_events" USING btree ("order_id","created_at");--> statement-breakpoint
CREATE INDEX "idx_mkt_order_items_order" ON "manufacturing"."marketplace_order_items" USING btree ("order_id");--> statement-breakpoint
CREATE INDEX "idx_mkt_order_items_org_status" ON "manufacturing"."marketplace_order_items" USING btree ("organization_id","fulfillment_status");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_mkt_orders_number" ON "manufacturing"."marketplace_orders" USING btree ("order_number");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_mkt_orders_idempotency" ON "manufacturing"."marketplace_orders" USING btree ("idempotency_key");--> statement-breakpoint
CREATE INDEX "idx_mkt_orders_user_created" ON "manufacturing"."marketplace_orders" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "idx_mkt_orders_status_created" ON "manufacturing"."marketplace_orders" USING btree ("status","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_mkt_return_requests_number" ON "manufacturing"."marketplace_return_requests" USING btree ("return_number");--> statement-breakpoint
CREATE INDEX "idx_mkt_return_requests_user" ON "manufacturing"."marketplace_return_requests" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "idx_mkt_saved_addresses_user" ON "manufacturing"."marketplace_saved_addresses" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_mkt_support_messages_ticket" ON "manufacturing"."marketplace_support_messages" USING btree ("ticket_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_mkt_support_tickets_number" ON "manufacturing"."marketplace_support_tickets" USING btree ("ticket_number");--> statement-breakpoint
CREATE INDEX "idx_mkt_support_tickets_user" ON "manufacturing"."marketplace_support_tickets" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_mkt_wishlist_user_product" ON "manufacturing"."marketplace_wishlist_items" USING btree ("user_id","public_product_id");--> statement-breakpoint
CREATE INDEX "idx_mkt_wishlist_user" ON "manufacturing"."marketplace_wishlist_items" USING btree ("user_id");