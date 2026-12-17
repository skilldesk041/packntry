import { handleFactoryMutation } from "@/app/api/factory/_helpers";
import { upsertTaxMaster } from "@/modules/manufacturing/product-service";
import { taxMasterMutationSchema } from "@/validations/product";

export async function POST(request: Request) {
  return handleFactoryMutation(request, taxMasterMutationSchema, upsertTaxMaster);
}
