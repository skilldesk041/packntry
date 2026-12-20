import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createOTP } from "@better-auth/utils/otp";
import { generateRandomString, symmetricEncrypt } from "better-auth/crypto";
import { eq } from "drizzle-orm";
import { recordSecurityEvent } from "@/server/auth/audit";
import { ROLE_CODES } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import { closeDatabasePool } from "@/server/db/pool";
import { roles, twoFactors, userPlatformRoles, users } from "@/server/db/schema";

async function main(): Promise<void> {
  const email = process.env.SUPER_ADMIN_EMAIL?.trim().toLowerCase();
  const authSecret = process.env.BETTER_AUTH_SECRET;
  if (!email || !authSecret || authSecret.length < 32) {
    console.error("ERROR: SUPER_ADMIN_EMAIL and BETTER_AUTH_SECRET (>=32 chars) are required.");
    process.exit(1);
  }

  const db = getDb();
  const [admin] = await db
    .select({ id: users.id, email: users.email })
    .from(users)
    .innerJoin(userPlatformRoles, eq(userPlatformRoles.userId, users.id))
    .innerJoin(roles, eq(roles.id, userPlatformRoles.roleId))
    .where(eq(users.emailNormalized, email))
    .limit(1);

  if (!admin) {
    console.error("ERROR: Provisioned Super Admin user not found for SUPER_ADMIN_EMAIL.");
    process.exit(1);
  }

  const [existing] = await db
    .select({ id: twoFactors.id, verified: twoFactors.verified })
    .from(twoFactors)
    .where(eq(twoFactors.userId, admin.id))
    .limit(1);

  if (existing && existing.verified && !process.argv.includes("--force")) {
    console.error("REFUSED: TOTP is already enrolled for Super Admin. Pass --force to rotate.");
    process.exit(1);
  }

  const secret = generateRandomString(32);
  const backupCodes = Array.from({ length: 8 }, () => generateRandomString(10, "A-Z", "0-9"));
  const encryptedSecret = await symmetricEncrypt({ key: authSecret, data: secret });
  const encryptedBackupCodes = await symmetricEncrypt({
    key: authSecret,
    data: JSON.stringify(backupCodes),
  });

  if (existing) {
    await db
      .update(twoFactors)
      .set({
        secret: encryptedSecret,
        backupCodes: encryptedBackupCodes,
        verified: true,
        failedVerificationCount: 0,
        lockedUntil: null,
        updatedAt: new Date(),
      })
      .where(eq(twoFactors.id, existing.id));
  } else {
    await db.insert(twoFactors).values({
      userId: admin.id,
      secret: encryptedSecret,
      backupCodes: encryptedBackupCodes,
      verified: true,
    });
  }

  await db.update(users).set({ twoFactorEnabled: true }).where(eq(users.id, admin.id));

  const totpURI = createOTP(secret, { digits: 6 }).url("Packntry", admin.email);
  const parsedUri = new URL(totpURI);
  const base32Secret = parsedUri.searchParams.get("secret") ?? "";

  const outDir = path.join(process.cwd(), "tmp");
  mkdirSync(outDir, { recursive: true });
  const outFile = path.join(outDir, "super-admin-totp.txt");
  writeFileSync(
    outFile,
    [
      `Account: ${admin.email}`,
      `Issuer: Packntry`,
      `Base32 Setup Key (for Google/Microsoft Authenticator): ${base32Secret}`,
      `TOTP URI: ${totpURI}`,
      `Backup Codes: ${backupCodes.join(", ")}`,
      ``,
      `IMPORTANT: Delete this file after adding the key to your authenticator app.`,
    ].join("\n"),
    "utf8"
  );

  await recordSecurityEvent({
    eventType: "auth.super_admin.totp_enrolled",
    actorUserId: admin.id,
    targetId: admin.id,
    outcome: "success",
    metadata: { role: ROLE_CODES.SUPER_ADMIN },
  });

  console.info(
    "OK: Super Admin TOTP MFA enrolled. Setup details written to tmp/super-admin-totp.txt (gitignored)."
  );
}

main()
  .catch((err) => {
    console.error("ERROR:", err instanceof Error ? err.message : err);
    process.exit(1);
  })
  .finally(async () => {
    await closeDatabasePool();
  });
