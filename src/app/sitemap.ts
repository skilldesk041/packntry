import type { MetadataRoute } from "next";
import { getPublicAppUrl } from "@/config/app";
import { getPublishedProducts } from "@/modules/commerce/public-catalogue";

const STATIC_PUBLIC_ROUTES = [
  "",
  "/about",
  "/products",
  "/manufacturing",
  "/quality",
  "/business",
  "/distributors",
  "/software",
  "/software/mera-vyapar",
  "/contact",
  "/privacy",
  "/terms",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getPublicAppUrl();
  const entries: MetadataRoute.Sitemap = STATIC_PUBLIC_ROUTES.map((route) => ({
    url: `${baseUrl}${route || "/"}`,
    changeFrequency: route === "" || route === "/products" ? "weekly" : "monthly",
    priority: route === "" ? 1 : 0.7,
  }));

  const products = await getPublishedProducts({ page: 1, pageSize: 24 });
  for (const product of products.items) {
    entries.push({
      url: `${baseUrl}/products/${product.slug}`,
      changeFrequency: "weekly",
      priority: 0.8,
    });
  }

  return entries;
}
