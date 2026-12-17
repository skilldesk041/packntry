import { z } from "zod";
import { handleAdminMutation } from "@/app/api/su/_helpers";
import { upsertPublicCategory, upsertPublicProduct } from "@/modules/platform/admin-service";
import { categoryMutationSchema, productPublicationMutationSchema } from "@/validations/admin";

const productActionSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("category"), payload: categoryMutationSchema }),
  z.object({ kind: z.literal("product"), payload: productPublicationMutationSchema }),
]);

export async function POST(request: Request) {
  return handleAdminMutation(request, productActionSchema, async (data) => {
    if (data.kind === "category") {
      await upsertPublicCategory(data.payload);
    } else {
      await upsertPublicProduct(data.payload);
    }
  });
}
