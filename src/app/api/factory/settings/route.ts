import { handleFactoryMutation } from "@/app/api/factory/_helpers";
import { updateFactorySettings } from "@/modules/manufacturing/factory-service";
import { factorySettingsUpdateSchema } from "@/validations/factory";

export async function POST(request: Request) {
  return handleFactoryMutation(request, factorySettingsUpdateSchema, updateFactorySettings);
}
