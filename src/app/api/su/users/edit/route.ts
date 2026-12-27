import { z } from "zod";
import { handleAdminMutation } from "@/app/api/su/_helpers";
import { updatePlatformUserProfile } from "@/modules/platform/admin-service";

const editUserSchema = z.object({
  userId: z.string().uuid(),
  displayName: z.string().trim().max(120).optional(),
  email: z.string().trim().email().max(255).optional(),
  status: z.enum(["active", "suspended", "pending", "deactivated"]).optional(),
  emailVerified: z.boolean().optional(),
  reason: z.string().trim().max(300).optional(),
});

export async function POST(request: Request) {
  return handleAdminMutation(request, editUserSchema, async (data) => {
    await updatePlatformUserProfile(data);
    return { ok: true, userId: data.userId };
  });
}
