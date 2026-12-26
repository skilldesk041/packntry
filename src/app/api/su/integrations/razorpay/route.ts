import { revalidatePath } from "next/cache";
import { z } from "zod";
import { handleAdminMutation } from "@/app/api/su/_helpers";
import { recordSecurityEvent } from "@/server/auth/audit";
import { requireSuperAdminWithMfa } from "@/server/auth/guards";
import { saveRazorpayConfig } from "@/server/payments/razorpay-config";

const razorpayConfigSchema = z.object({
  enabled: z.boolean().default(true),
  mode: z.enum(["test", "live"]).default("test"),
  keyId: z.string().trim().min(6, "Razorpay Key ID is required (e.g. rzp_test_...)").max(120),
  keySecret: z.string().trim().max(200).optional(),
  webhookSecret: z.string().trim().max(200).optional(),
});

export async function POST(request: Request) {
  return handleAdminMutation(request, razorpayConfigSchema, async (data) => {
    const admin = await requireSuperAdminWithMfa();
    const summary = await saveRazorpayConfig({
      actorUserId: admin.userId,
      enabled: data.enabled,
      mode: data.mode,
      keyId: data.keyId,
      keySecret: data.keySecret,
      webhookSecret: data.webhookSecret,
    });

    await recordSecurityEvent({
      eventType: "su.integration.razorpay_updated",
      actorUserId: admin.userId,
      outcome: "success",
      metadata: {
        enabled: summary.enabled,
        mode: summary.mode,
        configured: summary.configured,
      },
    });

    revalidatePath("/su/integrations");
    revalidatePath("/customer/checkout");
    return summary;
  });
}
