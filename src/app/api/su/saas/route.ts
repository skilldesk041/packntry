import { z } from "zod";
import { handleAdminMutation } from "@/app/api/su/_helpers";
import {
  upsertSaasCoupon,
  upsertSaasPlan,
  upsertSoftwareProduct,
} from "@/modules/platform/admin-service";
import {
  saasCouponMutationSchema,
  saasPlanMutationSchema,
  softwareProductMutationSchema,
} from "@/validations/admin";

const saasActionSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("product"), payload: softwareProductMutationSchema }),
  z.object({ kind: z.literal("plan"), payload: saasPlanMutationSchema }),
  z.object({ kind: z.literal("coupon"), payload: saasCouponMutationSchema }),
]);

export async function POST(request: Request) {
  return handleAdminMutation(request, saasActionSchema, async (data) => {
    if (data.kind === "product") await upsertSoftwareProduct(data.payload);
    else if (data.kind === "plan") await upsertSaasPlan(data.payload);
    else await upsertSaasCoupon(data.payload);
  });
}
