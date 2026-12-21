import { z } from "zod";
import {
  PROVIDER_IDS,
  QUALITY_REQUIREMENTS,
  TASK_TYPES,
  type WorkloadEntry,
} from "@/types/workload";

export const workloadEntrySchema = z.object({
  id: z.string().min(1, "Workload ID is required."),
  label: z
    .string()
    .max(80, "Workload label must be 80 characters or fewer.")
    .trim(),
  providerId: z.enum(PROVIDER_IDS, {
    message: "Please select a supported AI provider.",
  }),
  modelId: z.string().min(1, "Please select a model option."),
  requestsPerMonth: z
    .number({ message: "Enter a valid number of requests." })
    .finite("Requests per month must be a finite number.")
    .int("Requests per month must be a whole number.")
    .min(0, "Requests per month cannot be negative.")
    .max(1_000_000_000, "Value exceeds supported maximum (1,000,000,000)."),
  avgInputTokens: z
    .number({ message: "Enter a valid input token count." })
    .finite("Input tokens must be a finite number.")
    .int("Input tokens must be a whole number.")
    .min(0, "Average input tokens cannot be negative.")
    .max(10_000_000, "Value exceeds supported maximum (10,000,000)."),
  avgOutputTokens: z
    .number({ message: "Enter a valid output token count." })
    .finite("Output tokens must be a finite number.")
    .int("Output tokens must be a whole number.")
    .min(0, "Average output tokens cannot be negative.")
    .max(10_000_000, "Value exceeds supported maximum (10,000,000)."),
  taskType: z.enum(TASK_TYPES, {
    message: "Please select a task type.",
  }),
  qualityRequirement: z.enum(QUALITY_REQUIREMENTS, {
    message: "Please select a quality requirement.",
  }),
  repeatedPrefixPct: z
    .number({ message: "Enter a valid percentage." })
    .finite("Percentage must be a finite number.")
    .min(0, "Percentage must be at least 0%.")
    .max(100, "Percentage cannot exceed 100%."),
  batchablePct: z
    .number({ message: "Enter a valid percentage." })
    .finite("Percentage must be a finite number.")
    .min(0, "Percentage must be at least 0%.")
    .max(100, "Percentage cannot exceed 100%."),
});

export const workloadsArraySchema = z.array(workloadEntrySchema);

export type WorkloadFieldErrors = Partial<Record<keyof WorkloadEntry, string>>;

export function validateWorkloadEntry(entry: WorkloadEntry): WorkloadFieldErrors {
  const result = workloadEntrySchema.safeParse(entry);
  if (result.success) return {};

  const fieldErrors: WorkloadFieldErrors = {};
  for (const issue of result.error.issues) {
    const key = issue.path[0] as keyof WorkloadEntry | undefined;
    if (key && !fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}

export function validateAllWorkloads(
  workloads: WorkloadEntry[]
): Record<string, WorkloadFieldErrors> {
  const errorsById: Record<string, WorkloadFieldErrors> = {};
  for (const workload of workloads) {
    const errors = validateWorkloadEntry(workload);
    if (Object.keys(errors).length > 0) {
      errorsById[workload.id] = errors;
    }
  }
  return errorsById;
}
