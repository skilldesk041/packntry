import { z } from "zod";
import { handleAdminMutation } from "@/app/api/su/_helpers";
import { upsertIntegrationConfig, upsertPlatformSettings } from "@/modules/platform/admin-service";
import {
  integrationConfigMutationSchema,
  platformSettingsMutationSchema,
} from "@/validations/admin";

const settingsActionSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("integration"), payload: integrationConfigMutationSchema }),
  z.object({ kind: z.literal("company_contact"), payload: platformSettingsMutationSchema }),
]);

export async function POST(request: Request) {
  return handleAdminMutation(request, settingsActionSchema, async (data) => {
    if (data.kind === "integration") await upsertIntegrationConfig(data.payload);
    else await upsertPlatformSettings(data.payload);
  });
}
