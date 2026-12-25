import { z } from "zod";
import { workloadsArraySchema } from "@/lib/validation";

/**
 * Strips CR/LF characters to prevent email header injection.
 */
export function sanitizeHeaderText(value: string): string {
  return value.replace(/[\r\n]+/g, " ").trim();
}

/**
 * Escapes HTML special characters before interpolating user input into email HTML.
 */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export const MONTHLY_SPEND_BANDS = [
  "under-500",
  "500-2000",
  "2000-10000",
  "10000-50000",
  "over-50000",
] as const;

export const sendReportEmailSchema = z.object({
  name: z
    .string({ message: "Please enter your name." })
    .trim()
    .min(2, "Name must be at least 2 characters.")
    .max(80, "Name must be 80 characters or fewer."),
  email: z
    .string({ message: "Please enter your email address." })
    .trim()
    .toLowerCase()
    .email("Please enter a valid email address.")
    .max(160, "Email address is too long."),
  companyName: z
    .string()
    .trim()
    .max(100, "Company name must be 100 characters or fewer.")
    .optional()
    .default(""),
  role: z
    .string()
    .trim()
    .max(80, "Role must be 80 characters or fewer.")
    .optional()
    .default(""),
  monthlySpendBand: z
    .enum(MONTHLY_SPEND_BANDS)
    .optional(),
  reportPublicId: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9_-]{16,64}$/, "Invalid report link identifier.")
    .optional(),
  /** Optional fallback workloads so server can recompute verified summary if Firestore is unconfigured. */
  workloads: workloadsArraySchema.min(1).max(50).optional(),
  routingSimplePct: z.number().finite().min(0).max(1).optional(),
  includeCommittedCapacity: z.boolean().optional(),
});

export type SendReportEmailInput = z.infer<typeof sendReportEmailSchema>;
