import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { requireTestDatabaseUrl } from "@/config/env";
import { createDrizzleClient, type PackntryDatabase } from "@/server/db/client";
import { createManagedPool } from "@/server/db/pool";
import {
  distributorApplications,
  publicCategories,
  publicEnquiries,
  publicProducts,
} from "@/server/db/schema";
import type { Pool } from "pg";

let pool: Pool | undefined;
let db: PackntryDatabase;

const createdEnquiryIds: string[] = [];
const createdDistIds: string[] = [];
const createdProductIds: string[] = [];
const createdCategoryIds: string[] = [];

describe("PostgreSQL Phase 05 Public Catalogue & Enquiry Integration", () => {
  beforeAll(async () => {
    const testUrl = requireTestDatabaseUrl();
    pool = createManagedPool(testUrl);
    db = createDrizzleClient(pool);
    await pool.query("SELECT 1");
  });

  afterAll(async () => {
    if (db) {
      for (const id of createdEnquiryIds) {
        await db.delete(publicEnquiries).where(eq(publicEnquiries.id, id));
      }
      for (const id of createdDistIds) {
        await db.delete(distributorApplications).where(eq(distributorApplications.id, id));
      }
      for (const id of createdProductIds) {
        await db.delete(publicProducts).where(eq(publicProducts.id, id));
      }
      for (const id of createdCategoryIds) {
        await db.delete(publicCategories).where(eq(publicCategories.id, id));
      }
    }
    if (pool) {
      await pool.end();
    }
  });

  it("verifies Phase 05 CMS and public catalogue tables exist", async () => {
    const res = await db.execute(sql`
      SELECT table_schema || '.' || table_name AS full_name
      FROM information_schema.tables
      WHERE (table_schema = 'platform' AND table_name IN ('cms_pages', 'site_settings'))
      OR (table_schema = 'manufacturing' AND table_name IN (
        'public_categories', 'public_products', 'public_enquiries', 'distributor_applications'
      ))
      ORDER BY full_name
    `);
    const names = res.rows.map((r) => (r as { full_name: string }).full_name);
    expect(names).toEqual([
      "manufacturing.distributor_applications",
      "manufacturing.public_categories",
      "manufacturing.public_enquiries",
      "manufacturing.public_products",
      "platform.cms_pages",
      "platform.site_settings",
    ]);
  });

  it("persists public enquiries and distributor applications with constrained initial statuses", async () => {
    const suffix = Date.now().toString();
    const [cat] = await db
      .insert(publicCategories)
      .values({
        slug: `test-cups-${suffix}`,
        name: "Test Paper Cups",
        status: "published",
      })
      .returning({ id: publicCategories.id });
    createdCategoryIds.push(cat.id);

    const [prod] = await db
      .insert(publicProducts)
      .values({
        categoryId: cat.id,
        slug: `test-cup-250ml-${suffix}`,
        name: "Test 250ml Paper Cup",
        shortDescription: "Synthetic test product",
        description: "Synthetic test product description",
        status: "published",
      })
      .returning({ id: publicProducts.id });
    createdProductIds.push(prod.id);

    const [enq] = await db
      .insert(publicEnquiries)
      .values({
        referenceNumber: `ENQ-TEST-${suffix}`,
        enquiryType: "product_enquiry",
        contactName: "Test Buyer",
        email: "buyer@example.com",
        productPublicationId: prod.id,
        message: "Synthetic integration test enquiry",
        status: "new",
      })
      .returning({ id: publicEnquiries.id, status: publicEnquiries.status });
    createdEnquiryIds.push(enq.id);
    expect(enq.status).toBe("new");

    const [dist] = await db
      .insert(distributorApplications)
      .values({
        referenceNumber: `DIST-TEST-${suffix}`,
        applicantName: "Test Applicant",
        businessName: "Test Agency",
        email: "dist@example.com",
        phone: "9999999999",
        city: "Pune",
        state: "Maharashtra",
        existingBusinessType: "Wholesaler",
        intendedServiceArea: "Pune",
        status: "pending_review",
      })
      .returning({ id: distributorApplications.id, status: distributorApplications.status });
    createdDistIds.push(dist.id);
    expect(dist.status).toBe("pending_review");
  });
});
