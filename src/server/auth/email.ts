import "server-only";
import { getServerEnv } from "@/config/env";
import { logger } from "@/server/logger";

export interface EmailDeliveryResult {
  accepted: boolean;
  provider: string;
  reason?: string;
}

/**
 * Email delivery boundary for verification and password recovery.
 * Never fabricates delivery success when EMAIL_PROVIDER is "unconfigured".
 */
export async function sendTransactionalAuthEmail(params: {
  to: string;
  subject: string;
  actionType: "email_verification" | "password_reset";
}): Promise<EmailDeliveryResult> {
  const env = getServerEnv();

  if (env.EMAIL_PROVIDER === "unconfigured") {
    logger.warn("Auth email not sent because EMAIL_PROVIDER is unconfigured", {
      actionType: params.actionType,
      provider: env.EMAIL_PROVIDER,
    });
    return {
      accepted: false,
      provider: env.EMAIL_PROVIDER,
      reason: "EMAIL_PROVIDER_UNCONFIGURED",
    };
  }

  // Provider transport wiring (SMTP / Resend) belongs to deployment environment setup.
  logger.warn("Configured email provider transport is not yet attached", {
    actionType: params.actionType,
    provider: env.EMAIL_PROVIDER,
  });
  return {
    accepted: false,
    provider: env.EMAIL_PROVIDER,
    reason: "EMAIL_TRANSPORT_NOT_IMPLEMENTED",
  };
}
