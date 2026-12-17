import { z } from "zod";
import { handleFactoryMutation } from "@/app/api/factory/_helpers";
import {
  decideApprovalRequest,
  submitApprovalRequest,
} from "@/modules/manufacturing/factory-service";
import { approvalDecisionSchema, approvalRequestSubmitSchema } from "@/validations/factory";

const approvalActionSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("submit"), payload: approvalRequestSubmitSchema }),
  z.object({ kind: z.literal("decide"), payload: approvalDecisionSchema }),
]);

export async function POST(request: Request) {
  return handleFactoryMutation(request, approvalActionSchema, async (data) => {
    if (data.kind === "submit") return submitApprovalRequest(data.payload);
    await decideApprovalRequest(data.payload);
  });
}
