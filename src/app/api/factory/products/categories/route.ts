import { handleFactoryMutation } from "@/app/api/factory/_helpers";
import { upsertProductCategory } from "@/modules/manufacturing/product-service";
import { productCategoryMutationSchema } from "@/validations/product";

export async function POST(request: Request) {
  return handleFactoryMutation(request, productCategoryMutationSchema, upsertProductCategory);
}
