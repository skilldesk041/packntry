import { describe, expect, it } from "vitest";
import {
  domainConfigUpdateSchema,
  generalFactorySettingsSchema,
  isValidOptionalGstin,
  isValidOptionalPan,
} from "@/validations/factory-settings-center";

describe("Factory Settings Center Validation", () => {
  it("validates GSTIN and PAN formats while allowing empty optional values", () => {
    expect(isValidOptionalGstin("")).toBe(true);
    expect(isValidOptionalGstin("09ABCDE1234F1Z5")).toBe(true);
    expect(isValidOptionalGstin("INVALID-GST")).toBe(false);

    expect(isValidOptionalPan("")).toBe(true);
    expect(isValidOptionalPan("ABCDE1234F")).toBe(true);
    expect(isValidOptionalPan("12345")).toBe(false);
  });

  it("validates general factory settings payloads", () => {
    const valid = generalFactorySettingsSchema.safeParse({
      factoryName: "Packntry Manufacturing Unit",
      employeeCodePrefix: "EMP",
      gstin: "09ABCDE1234F1Z5",
      pan: "ABCDE1234F",
      currency: "INR",
      timezone: "Asia/Kolkata",
      locale: "en-IN",
      contactEmail: "factory@packntry.com",
    });
    expect(valid.success).toBe(true);

    const invalid = generalFactorySettingsSchema.safeParse({
      factoryName: "A",
      employeeCodePrefix: "BAD PREFIX!",
      contactEmail: "not-an-email",
    });
    expect(invalid.success).toBe(false);
  });

  it("accepts only authorized configuration domains", () => {
    expect(
      domainConfigUpdateSchema.safeParse({
        domain: "production",
        config: { moPrefix: "MO", requireQualityCheck: true },
      }).success
    ).toBe(true);

    expect(
      domainConfigUpdateSchema.safeParse({
        domain: "platform_super_admin",
        config: {},
      }).success
    ).toBe(false);
  });
});
