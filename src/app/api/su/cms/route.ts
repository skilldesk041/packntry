import { handleAdminMutation } from "@/app/api/su/_helpers";
import { upsertCmsPage } from "@/modules/platform/admin-service";
import { cmsPageMutationSchema } from "@/validations/admin";

export async function POST(request: Request) {
  return handleAdminMutation(request, cmsPageMutationSchema, upsertCmsPage);
}
