import { handleAdminMutation } from "@/app/api/su/_helpers";
import { updateOrganizationStatus } from "@/modules/platform/admin-service";
import { organizationStatusMutationSchema } from "@/validations/admin";

export async function POST(request: Request) {
  return handleAdminMutation(request, organizationStatusMutationSchema, updateOrganizationStatus);
}
