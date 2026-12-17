import "server-only";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { desc, eq } from "drizzle-orm";
import { recordSecurityEvent } from "@/server/auth/audit";
import { requireSuperAdminWithMfa } from "@/server/auth/guards";
import { getDb } from "@/server/db/client";
import { mediaAssets } from "@/server/db/schema";
import { ValidationError } from "@/server/errors";

export const MAX_MEDIA_BYTES = 5 * 1024 * 1024; // 5 MB

export type AllowedImageMime = "image/png" | "image/jpeg" | "image/webp";

/**
 * Validates file magic bytes to prevent spoofed MIME types, SVG/XSS, or executables.
 */
export function detectSafeImageMime(buffer: Uint8Array): AllowedImageMime | null {
  if (buffer.length < 12) return null;

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
    return "image/png";
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }

  // WebP: RIFF....WEBP
  if (
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return "image/webp";
  }

  return null;
}

export function sanitizeOriginalFilename(name: string): string {
  const base = path.basename(name).replace(/[^a-zA-Z0-9._-]/g, "_");
  return base.slice(0, 120) || "upload";
}

export async function listMediaAssets(limit = 24) {
  const db = getDb();
  return db
    .select({
      id: mediaAssets.id,
      filename: mediaAssets.filename,
      storageKey: mediaAssets.storageKey,
      mimeType: mediaAssets.mimeType,
      byteSize: mediaAssets.byteSize,
      altText: mediaAssets.altText,
      createdAt: mediaAssets.createdAt,
    })
    .from(mediaAssets)
    .orderBy(desc(mediaAssets.createdAt))
    .limit(Math.min(50, Math.max(1, limit)));
}

export async function uploadValidatedMedia(params: {
  fileBytes: Uint8Array;
  originalFilename: string;
  altText?: string;
}) {
  const actor = await requireSuperAdminWithMfa();

  if (params.fileBytes.byteLength === 0 || params.fileBytes.byteLength > MAX_MEDIA_BYTES) {
    throw new ValidationError("File size must be between 1 byte and 5 MB.");
  }

  const mimeType = detectSafeImageMime(params.fileBytes);
  if (!mimeType) {
    throw new ValidationError("Only PNG, JPEG, and WebP images are permitted.");
  }

  const ext = mimeType === "image/png" ? "png" : mimeType === "image/jpeg" ? "jpg" : "webp";
  const storageKey = `${crypto.randomUUID()}.${ext}`;
  const uploadDir = path.resolve(process.cwd(), "tmp", "uploads");
  await fs.mkdir(uploadDir, { recursive: true });
  await fs.writeFile(path.join(uploadDir, storageKey), params.fileBytes);

  const db = getDb();
  const [inserted] = await db
    .insert(mediaAssets)
    .values({
      filename: sanitizeOriginalFilename(params.originalFilename),
      storageKey,
      mimeType,
      byteSize: params.fileBytes.byteLength,
      altText: params.altText?.trim() || null,
      uploadedBy: actor.userId,
    })
    .returning({ id: mediaAssets.id, storageKey: mediaAssets.storageKey });

  await recordSecurityEvent({
    eventType: "cms.media.uploaded",
    actorUserId: actor.userId,
    targetId: inserted.id,
    outcome: "success",
  });

  return inserted;
}

export async function deleteMediaAsset(assetId: string) {
  const actor = await requireSuperAdminWithMfa();
  const db = getDb();
  const [deleted] = await db
    .delete(mediaAssets)
    .where(eq(mediaAssets.id, assetId))
    .returning({ id: mediaAssets.id, storageKey: mediaAssets.storageKey });

  if (deleted) {
    const filePath = path.resolve(
      process.cwd(),
      "tmp",
      "uploads",
      path.basename(deleted.storageKey)
    );
    await fs.unlink(filePath).catch(() => undefined);
    await recordSecurityEvent({
      eventType: "cms.media.deleted",
      actorUserId: actor.userId,
      targetId: deleted.id,
      outcome: "success",
    });
  }
}
