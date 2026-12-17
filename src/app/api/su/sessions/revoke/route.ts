import { z } from "zod";
import { handleAdminMutation } from "@/app/api/su/_helpers";
import { revokeUserSession } from "@/modules/platform/admin-service";

const revokeSchema = z.object({ sessionId: z.string().uuid() });

export async function POST(request: Request) {
  return handleAdminMutation(request, revokeSchema, async ({ sessionId }) => {
    await revokeUserSession(sessionId);
  });
}
