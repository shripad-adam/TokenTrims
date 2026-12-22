"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import {
  PROVIDER_BY_ID,
  QUALITY_REQUIREMENT_OPTIONS,
  TASK_TYPE_OPTIONS,
} from "@/constants/providers";
import type { WorkloadFieldErrors } from "@/lib/validation";
import { formatCompactNumber } from "@/lib/utils";
import type { QualityRequirement, TaskType, WorkloadEntry } from "@/types/workload";
import { ProviderSelect } from "./ProviderSelect";

interface NumericFieldProps {
  id: string;
  label: string;
  value: number;
  suffix?: string;
  hint?: string;
  error?: string;
  inferred?: boolean;
  min?: number;
  max?: number;
  step?: number;
  onChange: (next: number) => void;
}

/**
 * Controlled numeric input that keeps raw text draft while typing so users can
 * clear the field or enter negative/out-of-range values and receive immediate
 * Zod inline feedback without cursor jumps or silent coercion.
 */
function NumericField({
  id,
  label,
  value,
  suffix,
  hint,
  error,
  inferred = false,
  min,
  max,
  step = 1,
  onChange,
}: NumericFieldProps) {
  const [localDraft, setLocalDraft] = useState<string | null>(null);

  const displayValue =
    localDraft !== null
      ? localDraft
      : Number.isFinite(value)
        ? String(value)
        : "";

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    setLocalDraft(raw);
    if (raw.trim() === "") {
      onChange(Number.NaN);
      return;
    }
    onChange(Number(raw));
  };

  const handleBlur = () => {
    if (localDraft === null) return;
    const trimmed = localDraft.trim();
    if (trimmed === "") return;
    const parsed = Number(trimmed);
    if (Number.isFinite(parsed) && parsed === value) {
      setLocalDraft(null);
    }
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={id}>{label}</Label>
        {inferred && (
          <Badge variant="amber" className="px-2 py-0 text-[10px]">
            AI-inferred
          </Badge>
        )}
      </div>
      <div className="relative">
        <Input
          id={id}
          type="number"
          inputMode="decimal"
          min={min}
          max={max}
          step={step}
          value={displayValue}
          onChange={handleChange}
          onBlur={handleBlur}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-err` : hint ? `${id}-hint` : undefined}
          className={suffix ? "pr-9 font-mono" : "font-mono"}
        />
        {suffix && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono text-xs text-slate-400"
          >
            {suffix}
          </span>
        )}
      </div>
      {error ? (
        <p id={`${id}-err`} className="text-xs text-rose-600" role="alert">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="text-[11px] text-slate-500">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

interface WorkloadCardProps {
  index: number;
  workload: WorkloadEntry;
  errors: WorkloadFieldErrors;
  onUpdate: <K extends keyof WorkloadEntry>(
    id: string,
    field: K,
    value: WorkloadEntry[K]
  ) => void;
  onRemove: (id: string) => void;
}

export function WorkloadCard({
  index,
  workload,
  errors,
  onUpdate,
  onRemove,
}: WorkloadCardProps) {
  const provider = PROVIDER_BY_ID[workload.providerId];
  const hasErrors = Object.keys(errors).length > 0;
  const inferred = workload.inferredFields ?? {};
  const inferredCount = Object.values(inferred).filter(Boolean).length;

  const safeRequests = Number.isFinite(workload.requestsPerMonth)
    ? Math.max(0, workload.requestsPerMonth)
    : 0;
  const safeInput = Number.isFinite(workload.avgInputTokens)
    ? Math.max(0, workload.avgInputTokens)
    : 0;
  const safeOutput = Number.isFinite(workload.avgOutputTokens)
    ? Math.max(0, workload.avgOutputTokens)
    : 0;

  const monthlyTotalTokens = safeRequests * (safeInput + safeOutput);

  return (
    <Card
      className={
        hasErrors
          ? "border-rose-300 shadow-[0_1px_3px_rgba(225,29,72,0.08)] transition-colors"
          : inferredCount > 0
            ? "border-amber-200 transition-colors hover:border-amber-300"
            : "border-slate-200/90 transition-colors hover:border-slate-300"
      }
    >
      <CardHeader className="pb-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 items-center gap-3 min-w-0">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#0b1220] font-mono text-xs font-semibold text-teal-300">
              {String(index + 1).padStart(2, "0")}
            </span>
            <div className="flex-1 min-w-0 max-w-sm">
              <Label htmlFor={`${workload.id}-label`} className="sr-only">
                Workload name
              </Label>
              <Input
                id={`${workload.id}-label`}
                value={workload.label}
                onChange={(e) => onUpdate(workload.id, "label", e.target.value)}
                placeholder={`Workload ${index + 1} (e.g. Support Chatbot)`}
                aria-invalid={Boolean(errors.label)}
                className="h-8.5 border-transparent bg-slate-50 px-2.5 text-sm font-semibold text-slate-900 hover:bg-slate-100 focus-visible:border-teal-600 focus-visible:bg-white"
              />
              {errors.label && (
                <p className="mt-1 text-xs text-rose-600" role="alert">
                  {errors.label}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {inferredCount > 0 && (
              <Badge variant="amber" className="text-[11px]">
                {inferredCount} AI-inferred
              </Badge>
            )}
            <Badge variant="outline" className="font-mono text-[11px]">
              {provider.shortName}
            </Badge>
            <Badge variant="secondary" className="font-mono text-[11px]">
              ~{formatCompactNumber(monthlyTotalTokens)} tokens/mo
            </Badge>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onRemove(workload.id)}
              className="h-8 px-2.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700"
              aria-label={`Remove ${workload.label || `Workload ${index + 1}`}`}
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Remove</span>
            </Button>
          </div>
        </div>
      </CardHeader>

      <Separator />

      <CardContent className="space-y-5 pt-5">
        {/* Provider & Model */}
        <ProviderSelect
          idPrefix={workload.id}
          providerId={workload.providerId}
          modelId={workload.modelId}
          providerError={errors.providerId}
          modelError={errors.modelId}
          providerInferred={Boolean(inferred.providerId)}
          modelInferred={Boolean(inferred.modelId)}
          onProviderChange={(val) => onUpdate(workload.id, "providerId", val)}
          onModelChange={(val) => onUpdate(workload.id, "modelId", val)}
        />

        {/* Volume Metrics */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <NumericField
            id={`${workload.id}-requests`}
            label="Requests Per Month"
            value={workload.requestsPerMonth}
            min={0}
            step={1}
            inferred={Boolean(inferred.requestsPerMonth)}
            hint="Estimated monthly API calls."
            error={errors.requestsPerMonth}
            onChange={(val) => onUpdate(workload.id, "requestsPerMonth", val)}
          />
          <NumericField
            id={`${workload.id}-input-tokens`}
            label="Avg Input Tokens / Request"
            value={workload.avgInputTokens}
            min={0}
            step={1}
            inferred={Boolean(inferred.avgInputTokens)}
            hint="System prompt + user input + context."
            error={errors.avgInputTokens}
            onChange={(val) => onUpdate(workload.id, "avgInputTokens", val)}
          />
          <NumericField
            id={`${workload.id}-output-tokens`}
            label="Avg Output Tokens / Request"
            value={workload.avgOutputTokens}
            min={0}
            step={1}
            inferred={Boolean(inferred.avgOutputTokens)}
            hint="Average generated response tokens."
            error={errors.avgOutputTokens}
            onChange={(val) => onUpdate(workload.id, "avgOutputTokens", val)}
          />
        </div>

        {/* Task Type & Quality Requirement */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor={`${workload.id}-task`}>Task Type</Label>
              {inferred.taskType && (
                <Badge variant="amber" className="px-2 py-0 text-[10px]">
                  AI-inferred
                </Badge>
              )}
            </div>
            <Select
              value={workload.taskType}
              onValueChange={(val) =>
                onUpdate(workload.id, "taskType", val as TaskType)
              }
            >
              <SelectTrigger
                id={`${workload.id}-task`}
                aria-invalid={Boolean(errors.taskType)}
              >
                <SelectValue placeholder="Select task type" />
              </SelectTrigger>
              <SelectContent>
                {TASK_TYPE_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.taskType ? (
              <p className="text-xs text-rose-600" role="alert">
                {errors.taskType}
              </p>
            ) : (
              <p className="text-[11px] text-slate-500">
                {
                  TASK_TYPE_OPTIONS.find((o) => o.value === workload.taskType)
                    ?.description
                }
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor={`${workload.id}-quality`}>Quality Requirement</Label>
              {inferred.qualityRequirement && (
                <Badge variant="amber" className="px-2 py-0 text-[10px]">
                  AI-inferred
                </Badge>
              )}
            </div>
            <Select
              value={workload.qualityRequirement}
              onValueChange={(val) =>
                onUpdate(
                  workload.id,
                  "qualityRequirement",
                  val as QualityRequirement
                )
              }
            >
              <SelectTrigger
                id={`${workload.id}-quality`}
                aria-invalid={Boolean(errors.qualityRequirement)}
              >
                <SelectValue placeholder="Select quality bar" />
              </SelectTrigger>
              <SelectContent>
                {QUALITY_REQUIREMENT_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.qualityRequirement ? (
              <p className="text-xs text-rose-600" role="alert">
                {errors.qualityRequirement}
              </p>
            ) : (
              <p className="text-[11px] text-slate-500">
                {
                  QUALITY_REQUIREMENT_OPTIONS.find(
                    (o) => o.value === workload.qualityRequirement
                  )?.description
                }
              </p>
            )}
          </div>
        </div>

        {/* Optimization Signal Percentages */}
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Optimization Signals (0–100%)
          </p>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <NumericField
              id={`${workload.id}-prefix-pct`}
              label="Repeated Input Prefix Percentage"
              value={workload.repeatedPrefixPct}
              suffix="%"
              min={0}
              max={100}
              step={1}
              inferred={Boolean(inferred.repeatedPrefixPct)}
              hint="Share of input tokens repeated across calls (system prompts, docs)."
              error={errors.repeatedPrefixPct}
              onChange={(val) => onUpdate(workload.id, "repeatedPrefixPct", val)}
            />
            <NumericField
              id={`${workload.id}-batch-pct`}
              label="Requests That Can Wait Up To 24 Hours"
              value={workload.batchablePct}
              suffix="%"
              min={0}
              max={100}
              step={1}
              inferred={Boolean(inferred.batchablePct)}
              hint="Share of traffic eligible for asynchronous batch processing."
              error={errors.batchablePct}
              onChange={(val) => onUpdate(workload.id, "batchablePct", val)}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
