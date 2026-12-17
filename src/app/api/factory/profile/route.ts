import { handleFactoryMutation } from "@/app/api/factory/_helpers";
import { updateMyEmployeeProfile } from "@/modules/manufacturing/factory-service";
import { factorySelfProfileUpdateSchema } from "@/validations/factory";

export async function POST(request: Request) {
  return handleFactoryMutation(request, factorySelfProfileUpdateSchema, updateMyEmployeeProfile);
}
