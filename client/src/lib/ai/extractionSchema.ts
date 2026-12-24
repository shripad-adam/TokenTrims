import { z } from "zod";
import { MODEL_PRICING } from "@/data/modelPricing";
import { getDefaultModelId } from "@/constants/modelCatalog";
import {
  PROVIDER_IDS,
  QUALITY_REQUIREMENTS,
  TASK_TYPES,
  type ExtractableFieldKey,
  type ProviderId,
  type WorkloadEntry,
} from "@/types/workload";

export const MAX_EXTRACTION_INPUT_LENGTH = 4000;

export const extractRequestSchema = z.object({
  description: z
    .string({ message: "Please provide a workload description." })
    .trim()
    .min(10, "Please describe your workload in at least 10 characters.")
    .max(
      MAX_EXTRACTION_INPUT_LENGTH,
      `Description must be ${MAX_EXTRACTION_INPUT_LENGTH.toLocaleString()} characters or fewer.`
    ),
});

export const INFERRED_FIELD_KEYS = [
  "label",
  "providerId",
  "modelId",
  "requestsPerMonth",
  "avgInputTokens",
  "avgOutputTokens",
  "taskType",
  "qualityRequirement",
  "repeatedPrefixPct",
  "batchablePct",
] as const;

/**
 * Strict Zod schema for validating raw JSON returned by the LLM extraction route.
 * Unknown values MUST be returned as `null` rather than invented by the LLM.
 */
export const extractedWorkloadSchema = z.object({
  label: z.string().trim().max(80).nullable(),
  provider: z.enum(PROVIDER_IDS).nullable(),
  model: z.string().trim().max(120).nullable(),
  requestsPerMonth: z
    .number()
    .finite()
    .int()
    .min(0)
    .max(1_000_000_000)
    .nullable(),
  avgInputTokens: z
    .number()
    .finite()
    .int()
    .min(0)
    .max(10_000_000)
    .nullable(),
  avgOutputTokens: z
    .number()
    .finite()
    .int()
    .min(0)
    .max(10_000_000)
    .nullable(),
  taskType: z.enum(TASK_TYPES).nullable(),
  qualityRequirement: z.enum(QUALITY_REQUIREMENTS).nullable(),
  repeatedPrefixPct: z.number().finite().min(0).max(100).nullable(),
  batchablePct: z.number().finite().min(0).max(100).nullable(),
  inferredFields: z.array(z.enum(INFERRED_FIELD_KEYS)).default([]),
  confidenceNotes: z.string().trim().max(400).nullable().optional(),
});

export const extractionOutputSchema = z.object({
  workloads: z
    .array(extractedWorkloadSchema)
    .min(1, "No workloads could be extracted from the description.")
    .max(10, "A maximum of 10 workloads can be extracted per request."),
  warnings: z.array(z.string().max(300)).nullable().optional().default([]),
});

const INFERRED_KEY_ALIAS_MAP: Record<string, (typeof INFERRED_FIELD_KEYS)[number]> = {
  label: "label",
  provider: "providerId",
  providerId: "providerId",
  model: "modelId",
  modelId: "modelId",
  requestsPerMonth: "requestsPerMonth",
  avgInputTokens: "avgInputTokens",
  avgOutputTokens: "avgOutputTokens",
  taskType: "taskType",
  qualityRequirement: "qualityRequirement",
  repeatedPrefixPct: "repeatedPrefixPct",
  batchablePct: "batchablePct",
};

/**
 * Normalizes harmless LLM key-naming drift (e.g. "provider" -> "providerId"
 * inside `inferredFields`, or `null` for optional metadata fields) before
 * strict Zod validation. Does NOT coerce invalid enum values or out-of-range numbers.
 */
export function normalizeRawExtractionPayload(raw: unknown): unknown {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return raw;
  const obj = raw as Record<string, unknown>;
  const rawWorkloads = Array.isArray(obj.workloads) ? obj.workloads : null;
  if (!rawWorkloads) return raw;

  const workloads = rawWorkloads.map((item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return item;
    const wl = { ...(item as Record<string, unknown>) };

    if (Array.isArray(wl.inferredFields)) {
      wl.inferredFields = Array.from(
        new Set(
          wl.inferredFields
            .filter((k): k is string => typeof k === "string")
            .map((k) => INFERRED_KEY_ALIAS_MAP[k] ?? k)
        )
      );
    }

    if (wl.confidenceNotes === null) {
      delete wl.confidenceNotes;
    } else if (typeof wl.confidenceNotes === "string" && wl.confidenceNotes.length > 400) {
      wl.confidenceNotes = wl.confidenceNotes.slice(0, 400);
    }

    return wl;
  });

  return {
    ...obj,
    workloads,
    warnings: Array.isArray(obj.warnings) ? obj.warnings : [],
  };
}

export type ExtractedWorkload = z.infer<typeof extractedWorkloadSchema>;
export type ExtractionOutput = z.infer<typeof extractionOutputSchema>;

function generateWorkloadId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `wl-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Resolves a model string returned by the LLM to a verified catalog model ID
 * when an exact or unambiguous match exists; otherwise returns null so the user
 * knows the field was defaulted/inferred.
 */
function matchCatalogModelId(
  providerId: ProviderId,
  rawModel: string | null
): string | null {
  if (!rawModel) return null;
  const normalized = rawModel.trim().toLowerCase();
  const exact = MODEL_PRICING.find(
    (m) => m.modelId.toLowerCase() === normalized
  );
  if (exact) return exact.modelId;

  const byDisplay = MODEL_PRICING.find(
    (m) =>
      m.providerId === providerId &&
      m.displayName.toLowerCase().includes(normalized)
  );
  return byDisplay ? byDisplay.modelId : null;
}

/**
 * Converts validated nullable AI extraction items into editable WorkloadEntry
 * objects while explicitly flagging every defaulted or AI-inferred field.
 */
export function convertExtractedToWorkloads(
  output: ExtractionOutput
): { workloads: WorkloadEntry[]; summaryNote: string } {
  let defaultedCount = 0;

  const workloads: WorkloadEntry[] = output.workloads.map((item, idx) => {
    const inferredSet = new Set<ExtractableFieldKey>(item.inferredFields);
    const inferredFields: Partial<Record<ExtractableFieldKey, boolean>> = {};

    const mark = (field: ExtractableFieldKey, wasNullOrDefaulted: boolean) => {
      if (wasNullOrDefaulted || inferredSet.has(field)) {
        inferredFields[field] = true;
        if (wasNullOrDefaulted) defaultedCount += 1;
      }
    };

    const providerId: ProviderId = item.provider ?? "openai";
    mark("providerId", item.provider === null);

    const matchedModel = matchCatalogModelId(providerId, item.model);
    const modelId = matchedModel ?? getDefaultModelId(providerId);
    mark("modelId", matchedModel === null);

    const label = item.label ?? `Extracted Workload ${idx + 1}`;
    mark("label", item.label === null);

    const requestsPerMonth = item.requestsPerMonth ?? 10000;
    mark("requestsPerMonth", item.requestsPerMonth === null);

    const avgInputTokens = item.avgInputTokens ?? 800;
    mark("avgInputTokens", item.avgInputTokens === null);

    const avgOutputTokens = item.avgOutputTokens ?? 300;
    mark("avgOutputTokens", item.avgOutputTokens === null);

    const taskType = item.taskType ?? "chat";
    mark("taskType", item.taskType === null);

    const qualityRequirement = item.qualityRequirement ?? "good-enough-is-fine";
    mark("qualityRequirement", item.qualityRequirement === null);

    const repeatedPrefixPct = item.repeatedPrefixPct ?? 0;
    mark("repeatedPrefixPct", item.repeatedPrefixPct === null);

    const batchablePct = item.batchablePct ?? 0;
    mark("batchablePct", item.batchablePct === null);

    return {
      id: generateWorkloadId(),
      label,
      providerId,
      modelId,
      requestsPerMonth,
      avgInputTokens,
      avgOutputTokens,
      taskType,
      qualityRequirement,
      repeatedPrefixPct,
      batchablePct,
      inferredFields,
      source: "ai-extracted",
    };
  });

  const summaryNote =
    defaultedCount > 0
      ? `Extracted ${workloads.length} workload(s). ${defaultedCount} unspecified value(s) were prefilled with editable defaults and highlighted as "AI-inferred" — please review and confirm before calculating costs.`
      : `Extracted ${workloads.length} workload(s). Review all fields and confirm before calculating costs.`;

  return { workloads, summaryNote };
}
