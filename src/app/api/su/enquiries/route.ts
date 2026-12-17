import { z } from "zod";
import { handleAdminMutation } from "@/app/api/su/_helpers";
import { addEnquiryNote, updateEnquiryStatus } from "@/modules/platform/admin-service";
import { enquiryNoteSchema, enquiryStatusUpdateSchema } from "@/validations/admin";

const enquiryActionSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("status"), payload: enquiryStatusUpdateSchema }),
  z.object({ kind: z.literal("note"), payload: enquiryNoteSchema }),
]);

export async function POST(request: Request) {
  return handleAdminMutation(request, enquiryActionSchema, async (data) => {
    if (data.kind === "status") {
      await updateEnquiryStatus(data.payload);
    } else {
      await addEnquiryNote(data.payload);
    }
  });
}
