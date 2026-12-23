"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Calculator,
  CheckCircle2,
  Database,
  Info,
  Layers,
  Plus,
  RotateCcw,
} from "lucide-react";
import { OptimizationResults } from "@/components/results/OptimizationResults";
import { saveConfirmedAnalysisSnapshot } from "@/components/results/ResultsClientView";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useWorkloads } from "@/hooks/useWorkloads";
import {
  DEFAULT_ROUTING_SIMPLE_PCT,
  calculateOptimizedCost,
} from "@/lib/cost-engine";
import { formatCompactNumber, formatInteger } from "@/lib/utils";
import type { WorkloadEntry } from "@/types/workload";
import { AIExtractorPanel } from "./AIExtractorPanel";
import { WorkloadCard } from "./WorkloadCard";

export function WorkloadForm() {
  const {
    workloads,
    isHydrated,
    storageError,
    lastSavedAt,
    errorsById,
    resetVersion,
    addWorkload,
    removeWorkload,
    replaceWorkloads,
    updateWorkload,
    validateAll,
    resetWorkloads,
  } = useWorkloads();

  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [validationStatus, setValidationStatus] = useState<
    "idle" | "valid" | "invalid"
  >("idle");
  const [routingSimplePct, setRoutingSimplePct] = useState(
    DEFAULT_ROUTING_SIMPLE_PCT
  );
  const [includeCommittedCapacity, setIncludeCommittedCapacity] = useState(true);

  const errorCount = Object.values(errorsById).reduce(
    (sum, fieldErrs) => sum + Object.keys(fieldErrs).length,
    0
  );

  const totalRequests = workloads.reduce(
    (sum, w) =>
      sum +
      (Number.isFinite(w.requestsPerMonth) ? Math.max(0, w.requestsPerMonth) : 0),
    0
  );
  const totalInputTokens = workloads.reduce(
    (sum, w) =>
      sum +
      (Number.isFinite(w.requestsPerMonth) ? Math.max(0, w.requestsPerMonth) : 0) *
        (Number.isFinite(w.avgInputTokens) ? Math.max(0, w.avgInputTokens) : 0),
    0
  );
  const totalOutputTokens = workloads.reduce(
    (sum, w) =>
      sum +
      (Number.isFinite(w.requestsPerMonth) ? Math.max(0, w.requestsPerMonth) : 0) *
        (Number.isFinite(w.avgOutputTokens) ? Math.max(0, w.avgOutputTokens) : 0),
    0
  );

  const inferredTotal = workloads.reduce(
    (sum, w) =>
      sum +
      Object.values(w.inferredFields ?? {}).filter(Boolean).length,
    0
  );

  const optimizationResult = useMemo(() => {
    if (!confirmed || workloads.length === 0 || errorCount > 0) return null;
    return calculateOptimizedCost(workloads, {
      routingSimplePct,
      includeCommittedCapacity,
    });
  }, [confirmed, workloads, errorCount, routingSimplePct, includeCommittedCapacity]);

  const handleConfirmCalculate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const ok = validateAll();
    setValidationStatus(ok ? "valid" : "invalid");
    setConfirmed(ok);
    if (ok) {
      saveConfirmedAnalysisSnapshot({
        workloads,
        routingSimplePct,
        includeCommittedCapacity,
        confirmedAt: new Date().toISOString(),
      });
    }
  };

  const handleExtracted = (extractedWorkloads: WorkloadEntry[]) => {
    replaceWorkloads(extractedWorkloads);
    setConfirmed(false); // Never calculate costs before user confirmation
    setValidationStatus("idle");
  };

  const handleUpdateWorkload: typeof updateWorkload = (id, field, value) => {
    updateWorkload(id, field, value);
    if (confirmed) setConfirmed(false); // Require re-confirm after edits
  };

  const handleRemoveWorkload = (id: string) => {
    removeWorkload(id);
    if (confirmed) setConfirmed(false);
  };

  const handleAddWorkload = () => {
    addWorkload();
    if (confirmed) setConfirmed(false);
  };

  const handleConfirmReset = () => {
    resetWorkloads();
    setConfirmed(false);
    setValidationStatus("idle");
    setResetDialogOpen(false);
  };

  if (!isHydrated) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Loading saved workloads">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="h-20 animate-pulse rounded-xl border border-slate-200 bg-slate-100/80"
            />
          ))}
        </div>
        <div className="h-80 animate-pulse rounded-xl border border-slate-200 bg-slate-100/80" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* AI-Powered Plain-English Workload Extraction */}
      <AIExtractorPanel onExtracted={handleExtracted} />

      <form onSubmit={handleConfirmCalculate} noValidate className="space-y-6">
        {/* Input Volume Summary Bar */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Card className="border-slate-200/90 bg-white">
            <CardContent className="p-4">
              <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                Workloads
              </p>
              <p className="mt-1 font-mono text-2xl font-semibold text-[#0b1220]">
                {workloads.length}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Configured entries
              </p>
            </CardContent>
          </Card>

          <Card className="border-slate-200/90 bg-white">
            <CardContent className="p-4">
              <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                Monthly Requests
              </p>
              <p className="mt-1 font-mono text-2xl font-semibold text-[#0b1220]">
                {formatCompactNumber(totalRequests)}
              </p>
              <p className="mt-0.5 truncate text-[11px] text-slate-500">
                {formatInteger(totalRequests)} calls/mo
              </p>
            </CardContent>
          </Card>

          <Card className="border-slate-200/90 bg-white">
            <CardContent className="p-4">
              <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                Input Volume
              </p>
              <p className="mt-1 font-mono text-2xl font-semibold text-[#0b1220]">
                {formatCompactNumber(totalInputTokens)}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                tokens / month
              </p>
            </CardContent>
          </Card>

          <Card className="border-slate-200/90 bg-white">
            <CardContent className="p-4">
              <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                Output Volume
              </p>
              <p className="mt-1 font-mono text-2xl font-semibold text-[#0b1220]">
                {formatCompactNumber(totalOutputTokens)}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                tokens / month
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Toolbar: LocalStorage status + Add / Reset actions */}
        <div className="flex flex-col gap-3 rounded-xl border border-slate-200/90 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
            <Database className="h-4 w-4 text-teal-600" />
            <span>
              Auto-saved locally in browser
              {lastSavedAt ? ` · ${lastSavedAt}` : ""}
            </span>
            {inferredTotal > 0 && (
              <Badge variant="amber" className="text-[11px]">
                {inferredTotal} AI-inferred{" "}
                {inferredTotal === 1 ? "field" : "fields"} to review
              </Badge>
            )}
            {errorCount > 0 ? (
              <Badge variant="amber" className="font-mono text-[11px]">
                {errorCount} validation {errorCount === 1 ? "issue" : "issues"}
              </Badge>
            ) : (
              workloads.length > 0 && (
                <Badge variant="teal" className="text-[11px]">
                  Valid draft
                </Badge>
              )
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Dialog open={resetDialogOpen} onOpenChange={setResetDialogOpen}>
              <DialogTrigger asChild>
                <Button type="button" variant="outline" size="sm">
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Form
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Reset all workload entries?</DialogTitle>
                  <DialogDescription>
                    This clears your saved browser draft and restores a single
                    default workload entry. This action cannot be undone.
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setResetDialogOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={handleConfirmReset}
                  >
                    Reset to Default
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            <Button type="button" variant="teal" size="sm" onClick={handleAddWorkload}>
              <Plus className="h-4 w-4" />
              Add Workload
            </Button>
          </div>
        </div>

        {/* Storage warning if LocalStorage failed */}
        {storageError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <span>{storageError}</span>
          </div>
        )}

        {/* Workload Cards or Empty State */}
        {workloads.length === 0 ? (
          <Card className="border-dashed border-slate-300 bg-slate-50/60">
            <CardContent className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 shadow-xs">
                <Layers className="h-6 w-6" />
              </div>
              <h2 className="mt-4 text-base font-semibold text-[#0b1220]">
                No workloads added yet
              </h2>
              <p className="mt-1.5 max-w-sm text-sm text-slate-600">
                Describe your AI workload above or add one manually to calculate
                savings across 7 providers.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-2.5">
                <Button type="button" variant="teal" onClick={handleAddWorkload}>
                  <Plus className="h-4 w-4" />
                  Add Your First Workload
                </Button>
                <Button type="button" variant="outline" onClick={resetWorkloads}>
                  Restore Sample Default
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-5">
            {workloads.map((workload, index) => (
              <WorkloadCard
                key={`${workload.id}-${resetVersion}`}
                index={index}
                workload={workload}
                errors={errorsById[workload.id] ?? {}}
                onUpdate={handleUpdateWorkload}
                onRemove={handleRemoveWorkload}
              />
            ))}
          </div>
        )}

        {/* Confirmation Gate Footer */}
        <div className="flex flex-col gap-4 rounded-xl border border-slate-200/90 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-600 max-w-xl">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
            <p>
              <strong className="font-semibold text-slate-800">
                Confirm before calculating:
              </strong>{" "}
              Review all workload parameters (especially amber{" "}
              <span className="font-medium text-amber-800">AI-inferred</span>{" "}
              fields). Clicking calculate runs the deterministic TypeScript cost
              engine — never an LLM.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button type="button" variant="outline" onClick={handleAddWorkload}>
              <Plus className="h-4 w-4" />
              Add Another
            </Button>
            <Button type="submit" variant="default">
              <Calculator className="h-4 w-4" />
              Confirm Workloads &amp; Calculate Savings
            </Button>
          </div>
        </div>

        {validationStatus === "valid" && confirmed && errorCount === 0 && (
          <div
            role="status"
            className="flex flex-col gap-3 rounded-xl border border-teal-200 bg-teal-50/90 px-4 py-3.5 text-sm text-teal-950 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
              <div>
                <p className="font-semibold">
                  Confirmed {workloads.length}{" "}
                  {workloads.length === 1 ? "workload" : "workloads"} — showing
                  optimization results below.
                </p>
                <p className="mt-0.5 text-xs text-teal-800">
                  Editing any field above clears confirmation so you never view stale
                  cost calculations.
                </p>
              </div>
            </div>
            <Button variant="teal" size="sm" asChild className="self-start sm:self-auto">
              <Link href="/results">
                Open Full Dashboard
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        )}

        {validationStatus === "invalid" && (errorCount > 0 || workloads.length === 0) && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm text-rose-900"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" />
            <div>
              <p className="font-semibold">
                {workloads.length === 0
                  ? "Add at least one workload before calculating."
                  : `Please fix ${errorCount} validation ${
                      errorCount === 1 ? "error" : "errors"
                    } highlighted above.`}
              </p>
              <p className="mt-0.5 text-xs text-rose-700">
                Token counts and requests must be non-negative whole numbers, and
                percentages must be between 0% and 100%.
              </p>
            </div>
          </div>
        )}
      </form>

      {/* Deterministic Cost Optimization Results (only rendered after confirmation) */}
      {optimizationResult && (
        <OptimizationResults
          result={optimizationResult}
          routingSimplePct={routingSimplePct}
          includeCommittedCapacity={includeCommittedCapacity}
          onRoutingSplitChange={setRoutingSimplePct}
          onCommittedCapacityToggle={setIncludeCommittedCapacity}
        />
      )}
    </div>
  );
}
