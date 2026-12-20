import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";

export const ADMIN_PIN_HEADER = "x-packntry-admin-pin";

export function getAdminLoginConfig() {
  const email = process.env.SUPER_ADMIN_EMAIL?.trim().toLowerCase();
  const id = process.env.SUPER_ADMIN_ID?.trim();
  const password = process.env.SUPER_ADMIN_PASSWORD;
  const pin = process.env.SUPER_ADMIN_PIN;

  if (!email || !id || !password || password.length < 10 || !pin || pin.length < 12) {
    return null;
  }

  return { email, id, password, pin };
}

export function matchesAdminSecret(value: string, expected: string): boolean {
  const digest = (input: string) => createHash("sha256").update(input).digest();
  return timingSafeEqual(digest(value), digest(expected));
}
