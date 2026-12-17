import type { MetadataRoute } from "next";
import { getPublicAppUrl } from "@/config/app";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getPublicAppUrl();
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/su", "/factory", "/customer", "/saas", "/auth", "/api", "/dev"],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
