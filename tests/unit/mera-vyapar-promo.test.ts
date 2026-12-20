import { describe, expect, it } from "vitest";
import {
  DEFAULT_MERA_VYAPAR_PROMO,
  DEFAULT_MERA_VYAPAR_URL,
  resolveSafeExternalUrl,
  resolveSafePromoImageUrl,
} from "@/modules/commerce/mera-vyapar-promo";
import { meraVyaparPromoMutationSchema } from "@/validations/admin";

describe("Mera Vyapar Business Software Promotion Integration", () => {
  it("defaults all registration and access URLs to verified https://vyapar.sbci.online/", () => {
    expect(DEFAULT_MERA_VYAPAR_PROMO.registerUrl).toBe("https://vyapar.sbci.online/");
    expect(DEFAULT_MERA_VYAPAR_PROMO.accessUrl).toBe("https://vyapar.sbci.online/");
    expect(DEFAULT_MERA_VYAPAR_PROMO.registerCtaLabel).toBe("Register Now");
    expect(DEFAULT_MERA_VYAPAR_PROMO.accessCtaLabel).toBe("Access Mera Vyapar");
  });

  it("sanitizes external URLs and rejects unsafe or non-HTTPS protocols", () => {
    expect(resolveSafeExternalUrl("https://vyapar.sbci.online/")).toBe(
      "https://vyapar.sbci.online/"
    );
    expect(resolveSafeExternalUrl("http://vyapar.sbci.online/")).toBe(DEFAULT_MERA_VYAPAR_URL);
    expect(resolveSafeExternalUrl("javascript:alert(1)")).toBe(DEFAULT_MERA_VYAPAR_URL);
    expect(resolveSafeExternalUrl("https://user:pass@vyapar.sbci.online/")).toBe(
      DEFAULT_MERA_VYAPAR_URL
    );
    expect(resolveSafeExternalUrl("")).toBe(DEFAULT_MERA_VYAPAR_URL);
  });

  it("allows relative local assets or HTTPS image URLs only", () => {
    expect(resolveSafePromoImageUrl("/images/landing/mera-vyapar-showcase.jpg")).toBe(
      "/images/landing/mera-vyapar-showcase.jpg"
    );
    expect(resolveSafePromoImageUrl("javascript:alert(1)")).toBe(
      DEFAULT_MERA_VYAPAR_PROMO.imageUrl
    );
  });

  it("validates Super Admin CMS promotion updates with Zod", () => {
    const valid = meraVyaparPromoMutationSchema.safeParse({
      ...DEFAULT_MERA_VYAPAR_PROMO,
      status: "published",
    });
    expect(valid.success).toBe(true);

    const invalidHttp = meraVyaparPromoMutationSchema.safeParse({
      ...DEFAULT_MERA_VYAPAR_PROMO,
      registerUrl: "http://vyapar.sbci.online/",
      status: "published",
    });
    expect(invalidHttp.success).toBe(false);
  });
});
