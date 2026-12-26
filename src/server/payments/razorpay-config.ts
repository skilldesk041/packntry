import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "crypto";
import { eq } from "drizzle-orm";
import { getServerEnv, requireAuthSecret } from "@/config/env";
import { getDb } from "@/server/db/client";
import { integrationConfigs } from "@/server/db/schema";

const INTEGRATION_KEY = "razorpay";

function deriveKey(): Buffer {
  return createHash("sha256").update(requireAuthSecret()).digest();
}

export function encryptGatewaySecret(plaintext: string): string {
  const key = deriveKey();
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString("base64")}:${authTag.toString("base64")}:${encrypted.toString("base64")}`;
}

export function decryptGatewaySecret(ciphertext: string): string | null {
  try {
    const parts = ciphertext.split(":");
    if (parts.length !== 3) return null;
    const [ivB64, tagB64, dataB64] = parts;
    const key = deriveKey();
    const iv = Buffer.from(ivB64, "base64");
    const authTag = Buffer.from(tagB64, "base64");
    const encrypted = Buffer.from(dataB64, "base64");
    const decipher = createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(authTag);
    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
    return decrypted.toString("utf8");
  } catch {
    return null;
  }
}

interface StoredRazorpayConfig {
  enabled?: boolean;
  mode?: "test" | "live";
  keyId?: string;
  keySecretEncrypted?: string;
  keySecretHint?: string;
  webhookSecretEncrypted?: string;
  hasWebhookSecret?: boolean;
}

export interface RazorpayServerConfig {
  enabled: boolean;
  mode: "test" | "live";
  keyId: string;
  keySecret: string;
  webhookSecret: string | null;
  source: "database" | "environment";
}

export interface RazorpayPublicSummary {
  configured: boolean;
  enabled: boolean;
  mode: "test" | "live";
  keyId: string;
  hasKeySecret: boolean;
  keySecretHint: string | null;
  hasWebhookSecret: boolean;
  source: "database" | "environment" | "none";
}

function hasDb(): boolean {
  try {
    return Boolean(getServerEnv().DATABASE_URL);
  } catch {
    return false;
  }
}

export async function getRazorpayStoredConfig(): Promise<StoredRazorpayConfig | null> {
  if (!hasDb()) return null;
  try {
    const db = getDb();
    const [row] = await db
      .select({ publicConfig: integrationConfigs.publicConfig })
      .from(integrationConfigs)
      .where(eq(integrationConfigs.integrationKey, INTEGRATION_KEY))
      .limit(1);
    return (row?.publicConfig as StoredRazorpayConfig | undefined) ?? null;
  } catch {
    return null;
  }
}

export async function getRazorpayServerConfig(): Promise<RazorpayServerConfig | null> {
  const stored = await getRazorpayStoredConfig();
  if (stored?.keyId && stored.keySecretEncrypted) {
    const keySecret = decryptGatewaySecret(stored.keySecretEncrypted);
    const webhookSecret = stored.webhookSecretEncrypted
      ? decryptGatewaySecret(stored.webhookSecretEncrypted)
      : null;
    if (keySecret) {
      return {
        enabled: stored.enabled !== false,
        mode: stored.mode === "live" ? "live" : "test",
        keyId: stored.keyId.trim(),
        keySecret: keySecret.trim(),
        webhookSecret: webhookSecret?.trim() || process.env.RAZORPAY_WEBHOOK_SECRET || null,
        source: "database",
      };
    }
  }

  const envKeyId = process.env.RAZORPAY_KEY_ID?.trim();
  const envKeySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (envKeyId && envKeySecret) {
    return {
      enabled: true,
      mode: envKeyId.startsWith("rzp_live_") ? "live" : "test",
      keyId: envKeyId,
      keySecret: envKeySecret,
      webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET?.trim() || null,
      source: "environment",
    };
  }

  return null;
}

export async function getRazorpayPublicSummary(): Promise<RazorpayPublicSummary> {
  const stored = await getRazorpayStoredConfig();
  if (stored?.keyId) {
    const hasSecret = Boolean(stored.keySecretEncrypted);
    return {
      configured: hasSecret,
      enabled: stored.enabled !== false && hasSecret,
      mode: stored.mode === "live" ? "live" : "test",
      keyId: stored.keyId,
      hasKeySecret: hasSecret,
      keySecretHint: stored.keySecretHint ?? null,
      hasWebhookSecret: Boolean(stored.webhookSecretEncrypted || stored.hasWebhookSecret),
      source: "database",
    };
  }

  const envKeyId = process.env.RAZORPAY_KEY_ID?.trim() ?? "";
  const envKeySecret = process.env.RAZORPAY_KEY_SECRET?.trim() ?? "";
  if (envKeyId && envKeySecret) {
    return {
      configured: true,
      enabled: true,
      mode: envKeyId.startsWith("rzp_live_") ? "live" : "test",
      keyId: envKeyId,
      hasKeySecret: true,
      keySecretHint: `••••${envKeySecret.slice(-4)}`,
      hasWebhookSecret: Boolean(process.env.RAZORPAY_WEBHOOK_SECRET?.trim()),
      source: "environment",
    };
  }

  return {
    configured: false,
    enabled: false,
    mode: "test",
    keyId: "",
    hasKeySecret: false,
    keySecretHint: null,
    hasWebhookSecret: false,
    source: "none",
  };
}

export async function saveRazorpayConfig(params: {
  actorUserId: string;
  enabled: boolean;
  mode: "test" | "live";
  keyId: string;
  keySecret?: string;
  webhookSecret?: string;
}): Promise<RazorpayPublicSummary> {
  const db = getDb();
  const existing = await getRazorpayStoredConfig();

  const keySecretEncrypted = params.keySecret?.trim()
    ? encryptGatewaySecret(params.keySecret.trim())
    : existing?.keySecretEncrypted;

  const keySecretHint = params.keySecret?.trim()
    ? `••••${params.keySecret.trim().slice(-4)}`
    : existing?.keySecretHint;

  const webhookSecretEncrypted = params.webhookSecret?.trim()
    ? encryptGatewaySecret(params.webhookSecret.trim())
    : existing?.webhookSecretEncrypted;

  const hasSecret = Boolean(keySecretEncrypted);
  const nextPublicConfig: StoredRazorpayConfig = {
    enabled: params.enabled,
    mode: params.mode,
    keyId: params.keyId.trim(),
    keySecretEncrypted,
    keySecretHint,
    webhookSecretEncrypted,
    hasWebhookSecret: Boolean(webhookSecretEncrypted),
  };

  const status = !params.enabled
    ? "disabled"
    : hasSecret && params.keyId.trim()
      ? "verified"
      : "configured";

  const [existingRow] = await db
    .select({ id: integrationConfigs.id })
    .from(integrationConfigs)
    .where(eq(integrationConfigs.integrationKey, INTEGRATION_KEY))
    .limit(1);

  if (existingRow) {
    await db
      .update(integrationConfigs)
      .set({
        displayName: "Razorpay Payment Gateway",
        category: "payments",
        status,
        publicConfig: nextPublicConfig as unknown as Record<string, unknown>,
        updatedBy: params.actorUserId,
        updatedAt: new Date(),
      })
      .where(eq(integrationConfigs.id, existingRow.id));
  } else {
    await db.insert(integrationConfigs).values({
      integrationKey: INTEGRATION_KEY,
      displayName: "Razorpay Payment Gateway",
      category: "payments",
      status,
      publicConfig: nextPublicConfig as unknown as Record<string, unknown>,
      updatedBy: params.actorUserId,
    });
  }

  return getRazorpayPublicSummary();
}
