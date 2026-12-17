import { handleFactoryMutation } from "@/app/api/factory/_helpers";
import { upsertMeasurementUnit } from "@/modules/manufacturing/product-service";
import { measurementUnitMutationSchema } from "@/validations/product";

export async function POST(request: Request) {
  return handleFactoryMutation(request, measurementUnitMutationSchema, upsertMeasurementUnit);
}
