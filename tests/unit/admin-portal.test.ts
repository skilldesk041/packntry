import { describe, expect, it } from "vitest";
import { PORTAL_NAVIGATION } from "@/config/navigation";
import { detectSafeImageMime, sanitizeOriginalFilename } from "@/modules/platform/media-service";
import {
  isValidDistributorTransition,
  isValidEnquiryTransition,
  saasCouponMutationSchema,
  saasPlanMutationSchema,
} from "@/validations/admin";

describe("Phase 06 Super Admin Validation, Media Security & Navigation", () => {
  it("enforces valid enquiry and distributor status transitions", () => {
    expect(isValidEnquiryTransition("new", "in_review")).toBe(true);
    expect(isValidEnquiryTransition("closed", "new")).toBe(false);
    expect(isValidEnquiryTransition("new", "new")).toBe(false);

    expect(isValidDistributorTransition("pending_review", "approved")).toBe(true);
    expect(isValidDistributorTransition("approved", "rejected")).toBe(false);
  });

  it("validates SaaS plans with optional draft pricing and exact INR decimals", () => {
    const draftPlan = saasPlanMutationSchema.safeParse({
      productId: "00000000-0000-4000-8000-000000000001",
      code: "mv_starter",
      name: "Mera Vyapar Starter",
      billingInterval: "monthly",
      priceInr: "",
      status: "draft",
    });
    expect(draftPlan.success).toBe(true);

    const badPrice = saasPlanMutationSchema.safeParse({
      productId: "00000000-0000-4000-8000-000000000001",
      code: "mv_pro",
      name: "Mera Vyapar Pro",
      billingInterval: "monthly",
      priceInr: "abc",
      status: "draft",
    });
    expect(badPrice.success).toBe(false);
  });

  it("enforces percentage bounds on SaaS coupons", () => {
    const valid = saasCouponMutationSchema.safeParse({
      code: "WELCOME20",
      discountType: "percentage",
      discountValue: "20",
      status: "inactive",
    });
    expect(valid.success).toBe(true);

    const over100 = saasCouponMutationSchema.safeParse({
      code: "BAD150",
      discountType: "percentage",
      discountValue: "150",
      status: "inactive",
    });
    expect(over100.success).toBe(false);
  });

  it("detects safe image magic bytes and rejects SVG/executables", () => {
    const pngHeader = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    expect(detectSafeImageMime(pngHeader)).toBe("image/png");

    const jpegHeader = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect(detectSafeImageMime(jpegHeader)).toBe("image/jpeg");

    const svgBytes = new TextEncoder().encode("<svg onload=alert(1)>");
    expect(detectSafeImageMime(svgBytes)).toBeNull();

    expect(sanitizeOriginalFilename("../../evil<script>.png")).toBe("evil_script_.png");
  });

  it("registers all 20 approved Super Admin navigation routes", () => {
    const hrefs = PORTAL_NAVIGATION.su.flatMap((g) => g.items.map((i) => i.href));
    expect(hrefs).toHaveLength(20);
    expect(hrefs).toContain("/su");
    expect(hrefs).toContain("/su/users");
    expect(hrefs).toContain("/su/website");
    expect(hrefs).toContain("/su/settings");
  });
});
