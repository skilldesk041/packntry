import { z } from "zod";
import { handleFactoryMutation } from "@/app/api/factory/_helpers";
import {
  updateEmployeeStatus,
  updateFactoryEmployee,
} from "@/modules/manufacturing/factory-service";
import { factoryEmployeeStatusSchema, factoryEmployeeUpdateSchema } from "@/validations/factory";

const employeeActionSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("update"), payload: factoryEmployeeUpdateSchema }),
  z.object({ kind: z.literal("status"), payload: factoryEmployeeStatusSchema }),
]);

export async function POST(request: Request) {
  return handleFactoryMutation(request, employeeActionSchema, async (data) => {
    if (data.kind === "update") await updateFactoryEmployee(data.payload);
    else await updateEmployeeStatus(data.payload);
  });
}
