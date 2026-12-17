import { handleAdminMutation } from "@/app/api/su/_helpers";
import { reviewDistributorApplication } from "@/modules/platform/admin-service";
import { distributorReviewSchema } from "@/validations/admin";

export async function POST(request: Request) {
  return handleAdminMutation(request, distributorReviewSchema, reviewDistributorApplication);
}
