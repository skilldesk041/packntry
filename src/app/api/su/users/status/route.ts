import { handleAdminMutation } from "@/app/api/su/_helpers";
import { updateUserStatus } from "@/modules/platform/admin-service";
import { userStatusMutationSchema } from "@/validations/admin";

export async function POST(request: Request) {
  return handleAdminMutation(request, userStatusMutationSchema, updateUserStatus);
}
