import { NextResponse } from "next/server";
import { getPublishedCategories, getPublishedProducts } from "@/modules/commerce/public-catalogue";
import { toSafeErrorResponse, ValidationError } from "@/server/errors";
import { productCatalogueQuerySchema } from "@/validations/public";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const parsed = productCatalogueQuerySchema.safeParse({
      category: url.searchParams.get("category") ?? undefined,
      search: url.searchParams.get("search") ?? undefined,
      page: url.searchParams.get("page") ?? 1,
      pageSize: url.searchParams.get("pageSize") ?? 12,
    });

    if (!parsed.success) {
      throw new ValidationError("Invalid product catalogue query parameters.");
    }

    const [categories, products] = await Promise.all([
      getPublishedCategories(),
      getPublishedProducts({
        categorySlug: parsed.data.category,
        search: parsed.data.search,
        page: parsed.data.page,
        pageSize: parsed.data.pageSize,
      }),
    ]);

    return NextResponse.json(
      {
        categories,
        items: products.items,
        hasNextPage: products.hasNextPage,
      },
      { status: 200 }
    );
  } catch (error) {
    const safe = toSafeErrorResponse(error);
    return NextResponse.json(safe.body, { status: safe.statusCode });
  }
}
