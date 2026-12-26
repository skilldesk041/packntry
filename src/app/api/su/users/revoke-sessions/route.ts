import { z } from "zod";
import { handleAdminMutation } from "@/app/api/su/_helpers";
import { revokeAllUserSessions } from "@/modules/platform/admin-service";

const revokeSchema = z.object({
  userId: z.string().uuid(),
  reason: z.string().trim().max(300).optional(),
});

export async function POST(request: Request) {
  return handleAdminMutation(request, revokeSchema, async (data) => {
    const result = await revokeAllUserSessions(data.userId, data.reason);
    return { ok: true, ...result };
  });
}
