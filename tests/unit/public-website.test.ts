import { describe, expect, it } from "vitest";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import {
  getPublicLandingData,
  getPublishedCategories,
  getPublishedCmsPage,
  getPublishedProductBySlug,
  getPublishedProducts,
} from "@/modules/commerce/public-catalogue";
import { resetServerEnvCache } from "@/config/env";
import {
  distributorApplicationSchema,
  productCatalogueQuerySchema,
  publicEnquirySchema,
} from "@/validations/public";

describe("Phase 05 Public Website Validation, SEO & Graceful Empty State", () => {
  it("validates public enquiry payloads and rejects invalid input", () => {
    const valid = publicEnquirySchema.safeParse({
      enquiryType: "business_enquiry",
      contactName: "Aarav Sharma",
      email: "aarav@example.com",
      message: "Need 10,000 paper cups for catering supply.",
    });
    expect(valid.success).toBe(true);

    const invalid = publicEnquirySchema.safeParse({
      enquiryType: "business_enquiry",
      contactName: "A",
      email: "not-an-email",
      message: "short",
    });
    expect(invalid.success).toBe(false);
  });

  it("validates distributor applications without sensitive identity documents", () => {
    const valid = distributorApplicationSchema.safeParse({
      applicantName: "Rohan Patel",
      businessName: "Patel Packaging Traders",
      email: "rohan@example.com",
      phone: "9876543210",
      city: "Ahmedabad",
      state: "Gujarat",
      existingBusinessType: "Wholesaler",
      intendedServiceArea: "Ahmedabad District",
      interestedCategories: ["Paper cups", "Paper plates"],
    });
    expect(valid.success).toBe(true);
  });

  it("bounds product catalogue pagination pageSize to max 24 and validates sort", () => {
    const clamped = productCatalogueQuerySchema.safeParse({ page: 1, pageSize: 500 });
    expect(clamped.success).toBe(false);

    const validSort = productCatalogueQuerySchema.safeParse({
      category: "paper-cups",
      material: "Food-grade Paper",
      sort: "price_asc",
      page: 2,
      pageSize: 12,
    });
    expect(validSort.success).toBe(true);

    const badSort = productCatalogueQuerySchema.safeParse({ sort: "fake_popularity" });
    expect(badSort.success).toBe(false);
  });

  it("returns genuine empty states when DATABASE_URL is not configured", async () => {
    const prev = process.env.DATABASE_URL;
    try {
      delete process.env.DATABASE_URL;
      resetServerEnvCache();
      expect(await getPublishedCategories()).toEqual([]);
      expect(await getPublishedProducts()).toEqual({ items: [], hasNextPage: false });
      expect(await getPublishedProductBySlug("nonexistent")).toBeNull();
      expect(await getPublishedCmsPage("about")).toBeNull();
      expect(await getPublicLandingData()).toEqual({
        categories: [],
        featuredProducts: [],
        homeCms: null,
        contactSettings: null,
        landingSettings: null,
      });
    } finally {
      if (prev === undefined) delete process.env.DATABASE_URL;
      else process.env.DATABASE_URL = prev;
      resetServerEnvCache();
    }
  });

  it("excludes private portals and dev routes from robots.txt and sitemap.xml", async () => {
    const r = robots();
    const disallow = Array.isArray(r.rules) ? r.rules[0]?.disallow : r.rules.disallow;
    expect(disallow).toContain("/su");
    expect(disallow).toContain("/factory");
    expect(disallow).toContain("/customer");
    expect(disallow).toContain("/saas");
    expect(disallow).toContain("/dev");

    const sm = await sitemap();
    const urls = sm.map((entry) => entry.url);
    expect(urls.some((u) => u.endsWith("/products"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/software/mera-vyapar"))).toBe(true);
    expect(
      urls.some((u) => u.includes("/su") || u.includes("/factory") || u.includes("/dev"))
    ).toBe(false);
  });
});
