"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { ArrowRight, BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { buildReportDocument, toPublicReportDTO } from "@/lib/firestore/saveReport";
import { workloadsArraySchema } from "@/lib/validation";
import type { WorkloadEntry } from "@/types/workload";
import { ReportDashboard } from "./ReportDashboard";

export const LATEST_REPORT_STORAGE_KEY = "tokentrims:latest-report:v1";

export interface StoredAnalysisSnapshot {
  workloads: WorkloadEntry[];
  routingSimplePct: number;
  includeCommittedCapacity: boolean;
  confirmedAt: string;
}

interface SnapshotState {
  isHydrated: boolean;
  snapshot: StoredAnalysisSnapshot | null;
  error: string | null;
}

const SERVER_STATE: SnapshotState = {
  isHydrated: false,
  snapshot: null,
  error: null,
};

let cachedState: SnapshotState | null = null;
const listeners = new Set<() => void>();

function readSnapshot(): SnapshotState {
  try {
    const raw = window.localStorage.getItem(LATEST_REPORT_STORAGE_KEY);
    if (!raw) {
      return { isHydrated: true, snapshot: null, error: null };
    }
    const parsed = JSON.parse(raw) as Partial<StoredAnalysisSnapshot>;
    const validated = workloadsArraySchema.safeParse(parsed.workloads);
    if (!validated.success || validated.data.length === 0) {
      return {
        isHydrated: true,
        snapshot: null,
        error: "Your saved analysis could not be parsed. Please re-run the analysis.",
      };
    }
    return {
      isHydrated: true,
      snapshot: {
        workloads: validated.data,
        routingSimplePct:
          typeof parsed.routingSimplePct === "number"
            ? parsed.routingSimplePct
            : 0.7,
        includeCommittedCapacity:
          typeof parsed.includeCommittedCapacity === "boolean"
            ? parsed.includeCommittedCapacity
            : true,
        confirmedAt:
          typeof parsed.confirmedAt === "string"
            ? parsed.confirmedAt
            : new Date().toISOString(),
      },
      error: null,
    };
  } catch {
    return {
      isHydrated: true,
      snapshot: null,
      error: "Unable to read your saved analysis from browser storage.",
    };
  }
}

function getClientSnapshot(): SnapshotState {
  if (cachedState === null) {
    cachedState = readSnapshot();
  }
  return cachedState;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === LATEST_REPORT_STORAGE_KEY) {
      cachedState = readSnapshot();
      for (const l of listeners) l();
    }
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", onStorage);
  }
  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", onStorage);
    }
  };
}

export function saveConfirmedAnalysisSnapshot(
  snapshot: StoredAnalysisSnapshot
): void {
  try {
    window.localStorage.setItem(
      LATEST_REPORT_STORAGE_KEY,
      JSON.stringify(snapshot)
    );
    cachedState = { isHydrated: true, snapshot, error: null };
    for (const l of listeners) l();
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function ResultsClientView() {
  const state = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    () => SERVER_STATE
  );

  if (!state.isHydrated) {
    return (
      <div className="space-y-5" aria-busy="true" aria-label="Loading optimization report">
        <div className="h-36 animate-pulse rounded-2xl border border-slate-200 bg-slate-100/80" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-xl border border-slate-200 bg-slate-100/80"
            />
          ))}
        </div>
        <div className="h-72 animate-pulse rounded-xl border border-slate-200 bg-slate-100/80" />
      </div>
    );
  }

  if (state.error || !state.snapshot) {
    return (
      <Card className="border-dashed border-slate-300 bg-white">
        <CardContent className="flex flex-col items-center justify-center px-6 py-16 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-teal-700">
            <BarChart3 className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-xl font-semibold text-[#0b1220]">
            No confirmed optimization report yet
          </h1>
          <p className="mt-2 max-w-md text-sm text-slate-600">
            {state.error ??
              "Analyze your AI workloads first and click \"Confirm Workloads & Calculate Savings\" to generate your interactive results dashboard."}
          </p>
          <div className="mt-6">
            <Button variant="teal" asChild>
              <Link href="/analyze">
                Go to Workload Analyzer
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Deterministically compute report from confirmed workloads (zero hardcoded values)
  const { report } = buildReportDocument(
    state.snapshot.workloads,
    {
      routingSimplePct: state.snapshot.routingSimplePct,
      includeCommittedCapacity: state.snapshot.includeCommittedCapacity,
    },
    new Date(state.snapshot.confirmedAt)
  );

  return (
    <ReportDashboard
      report={toPublicReportDTO(report)}
      workloads={state.snapshot.workloads}
      routingSimplePct={state.snapshot.routingSimplePct}
      includeCommittedCapacity={state.snapshot.includeCommittedCapacity}
    />
  );
}
