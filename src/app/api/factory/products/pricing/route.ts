import { handleFactoryMutation } from "@/app/api/factory/_helpers";
import { updateVariantPricing } from "@/modules/manufacturing/product-service";
import { variantPricingUpdateSchema } from "@/validations/product";

export async function POST(request: Request) {
  return handleFactoryMutation(request, variantPricingUpdateSchema, updateVariantPricing);
}
