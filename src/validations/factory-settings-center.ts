import { z } from "zod";
import { FACTORY_SETTING_DOMAINS } from "@/server/db/schema/manufacturing/factory-settings";

const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;

export function isValidOptionalGstin(value: string): boolean {
  const cleaned = value.trim().toUpperCase();
  if (!cleaned) return true;
  return GSTIN_REGEX.test(cleaned);
}

export function isValidOptionalPan(value: string): boolean {
  const cleaned = value.trim().toUpperCase();
  if (!cleaned) return true;
  return PAN_REGEX.test(cleaned);
}

export const generalFactorySettingsSchema = z.object({
  factoryName: z.string().trim().min(2, "Factory name is required.").max(140),
  legalBusinessName: z.string().trim().max(160).optional().or(z.literal("")),
  employeeCodePrefix: z
    .string()
    .trim()
    .min(2, "Prefix must be 2–10 characters.")
    .max(10)
    .regex(/^[A-Za-z0-9_-]+$/, "Only letters, numbers, - and _ allowed."),
  gstin: z
    .string()
    .trim()
    .max(20)
    .optional()
    .or(z.literal(""))
    .refine(
      (v) => isValidOptionalGstin(v ?? ""),
      "Invalid GSTIN format (15-character Indian GSTIN)."
    ),
  pan: z
    .string()
    .trim()
    .max(16)
    .optional()
    .or(z.literal(""))
    .refine((v) => isValidOptionalPan(v ?? ""), "Invalid PAN format (e.g. ABCDE1234F)."),
  currency: z.string().trim().min(3).max(5).default("INR"),
  timezone: z.string().trim().min(3).max(64).default("Asia/Kolkata"),
  locale: z.string().trim().min(2).max(16).default("en-IN"),
  contactEmail: z
    .string()
    .trim()
    .max(160)
    .optional()
    .or(z.literal(""))
    .refine((v) => !v || z.string().email().safeParse(v).success, "Enter a valid contact email."),
  contactPhone: z.string().trim().max(32).optional().or(z.literal("")),
  address: z.string().trim().max(500).optional().or(z.literal("")),
});

export const domainConfigUpdateSchema = z.object({
  domain: z.enum(FACTORY_SETTING_DOMAINS),
  config: z.record(z.string(), z.unknown()),
});

export const settingsCenterPatchSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("general"),
    payload: generalFactorySettingsSchema,
  }),
  z.object({
    kind: z.literal("domain"),
    payload: domainConfigUpdateSchema,
  }),
]);
