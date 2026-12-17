import { z } from "zod";
import { handleFactoryMutation } from "@/app/api/factory/_helpers";
import {
  createFactoryDepartment,
  updateFactoryDepartment,
} from "@/modules/manufacturing/factory-service";
import {
  factoryDepartmentCreateSchema,
  factoryDepartmentUpdateSchema,
} from "@/validations/factory";

const deptActionSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("create"), payload: factoryDepartmentCreateSchema }),
  z.object({ kind: z.literal("update"), payload: factoryDepartmentUpdateSchema }),
]);

export async function POST(request: Request) {
  return handleFactoryMutation(request, deptActionSchema, async (data) => {
    if (data.kind === "create") return createFactoryDepartment(data.payload);
    await updateFactoryDepartment(data.payload);
  });
}
