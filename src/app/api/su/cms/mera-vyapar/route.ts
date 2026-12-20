import { handleAdminMutation } from "@/app/api/su/_helpers";
import { upsertMeraVyaparPromotion } from "@/modules/platform/admin-service";
import { meraVyaparPromoMutationSchema } from "@/validations/admin";

export async function POST(request: Request) {
  return handleAdminMutation(request, meraVyaparPromoMutationSchema, upsertMeraVyaparPromotion);
}
