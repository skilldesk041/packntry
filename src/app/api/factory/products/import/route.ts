import { z } from "zod";
import { handleFactoryMutation } from "@/app/api/factory/_helpers";
import { importProductsBatch } from "@/modules/manufacturing/product-service";
import { productImportRowSchema } from "@/validations/product";

const importPayloadSchema = z.object({
  rows: z.array(productImportRowSchema).min(1).max(500),
});

export async function POST(request: Request) {
  return handleFactoryMutation(request, importPayloadSchema, async ({ rows }) =>
    importProductsBatch(rows)
  );
}
