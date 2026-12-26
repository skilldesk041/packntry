import { NextResponse } from "next/server";
import {
  getPublishedCategories,
  searchPublishedProducts,
} from "@/modules/commerce/public-catalogue";
import { toSafeErrorResponse, ValidationError } from "@/server/errors";
import { productCatalogueQuerySchema } from "@/validations/public";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const searchParam = url.searchParams.get("q") ?? url.searchParams.get("search") ?? undefined;
    const parsed = productCatalogueQuerySchema.safeParse({
      category: url.searchParams.get("category") ?? undefined,
      search: searchParam,
      material: url.searchParams.get("material") ?? undefined,
      sort: url.searchParams.get("sort") ?? undefined,
      page: url.searchParams.get("page") ?? 1,
      pageSize: url.searchParams.get("pageSize") ?? 12,
    });

    if (!parsed.success) {
      throw new ValidationError("Invalid product catalogue query parameters.");
    }

    const rawMin = url.searchParams.get("minPrice");
    const rawMax = url.searchParams.get("maxPrice");
    const minPrice = rawMin !== null && rawMin !== "" ? Number(rawMin) : undefined;
    const maxPrice = rawMax !== null && rawMax !== "" ? Number(rawMax) : undefined;
    const size = url.searchParams.get("size")?.trim() || undefined;
    const wholesaleOnly = url.searchParams.get("wholesale") === "1";

    const [categories, result] = await Promise.all([
      getPublishedCategories(),
      searchPublishedProducts({
        q: parsed.data.search,
        categorySlug: parsed.data.category,
        material: parsed.data.material,
        size,
        wholesaleOnly,
        minPrice: Number.isFinite(minPrice) ? minPrice : undefined,
        maxPrice: Number.isFinite(maxPrice) ? maxPrice : undefined,
        sort: parsed.data.sort,
        page: parsed.data.page,
        pageSize: parsed.data.pageSize,
      }),
    ]);

    return NextResponse.json(
      {
        categories,
        items: result.items,
        totalCount: result.totalCount,
        hasNextPage: result.hasNextPage,
        facets: result.facets,
      },
      { status: 200 }
    );
  } catch (error) {
    const safe = toSafeErrorResponse(error);
    return NextResponse.json(safe.body, { status: safe.statusCode });
  }
}
