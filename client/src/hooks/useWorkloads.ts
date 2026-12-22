"use client";

import { useCallback, useSyncExternalStore } from "react";
import { getDefaultModelId, resolveModelId } from "@/constants/modelCatalog";
import {
  validateAllWorkloads,
  workloadsArraySchema,
  type WorkloadFieldErrors,
} from "@/lib/validation";
import type { ExtractableFieldKey, WorkloadEntry } from "@/types/workload";

const STORAGE_KEY = "tokentrims:workloads:v1";

function generateId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `wl-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function createDefaultWorkload(index = 1): WorkloadEntry {
  return {
    id: generateId(),
    label: `Workload ${index}`,
    providerId: "openai",
    modelId: getDefaultModelId("openai"),
    requestsPerMonth: 40000,
    avgInputTokens: 1200,
    avgOutputTokens: 350,
    taskType: "chat",
    qualityRequirement: "good-enough-is-fine",
    repeatedPrefixPct: 40,
    batchablePct: 0,
    source: "manual",
  };
}

interface WorkloadsSnapshot {
  isHydrated: boolean;
  workloads: WorkloadEntry[];
  errorsById: Record<string, WorkloadFieldErrors>;
  storageError: string | null;
  lastSavedAt: string | null;
  version: number;
}

const SERVER_SNAPSHOT: WorkloadsSnapshot = {
  isHydrated: false,
  workloads: [],
  errorsById: {},
  storageError: null,
  lastSavedAt: null,
  version: 0,
};

let clientSnapshot: WorkloadsSnapshot | null = null;
const listeners = new Set<() => void>();

function emitChange() {
  for (const listener of listeners) {
    listener();
  }
}

function normalizeLoadedWorkloads(rawWorkloads: WorkloadEntry[]): WorkloadEntry[] {
  return rawWorkloads.map((w) => ({
    ...w,
    modelId: resolveModelId(w.providerId, w.modelId),
  }));
}

function readFromStorage(): WorkloadsSnapshot {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      const validated = workloadsArraySchema.safeParse(parsed);
      if (validated.success) {
        const normalized = normalizeLoadedWorkloads(validated.data);
        return {
          isHydrated: true,
          workloads: normalized,
          errorsById: validateAllWorkloads(normalized),
          storageError: null,
          lastSavedAt: null,
          version: 0,
        };
      }
      return {
        isHydrated: true,
        workloads: [createDefaultWorkload(1)],
        errorsById: {},
        storageError:
          "Previously saved draft could not be parsed and was reset to defaults.",
        lastSavedAt: null,
        version: 0,
      };
    }
    return {
      isHydrated: true,
      workloads: [createDefaultWorkload(1)],
      errorsById: {},
      storageError: null,
      lastSavedAt: null,
      version: 0,
    };
  } catch {
    return {
      isHydrated: true,
      workloads: [createDefaultWorkload(1)],
      errorsById: {},
      storageError:
        "Browser storage is unavailable. Changes will remain in memory for this session.",
      lastSavedAt: null,
      version: 0,
    };
  }
}

function getClientSnapshot(): WorkloadsSnapshot {
  if (clientSnapshot === null) {
    clientSnapshot = readFromStorage();
  }
  return clientSnapshot;
}

function getServerSnapshot(): WorkloadsSnapshot {
  return SERVER_SNAPSHOT;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const handleStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      clientSnapshot = readFromStorage();
      emitChange();
    }
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }
  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

function commitSnapshot(nextWorkloads: WorkloadEntry[], bumpVersion = false) {
  const prev = getClientSnapshot();
  const nextErrors = validateAllWorkloads(nextWorkloads);
  let storageError: string | null = null;
  let lastSavedAt: string | null = prev.lastSavedAt;

  // Persist only when numeric fields are finite so clearing a field mid-edit
  // does not serialize NaN as null and corrupt the saved LocalStorage draft.
  const hasNonFiniteNumeric = nextWorkloads.some(
    (item) =>
      !Number.isFinite(item.requestsPerMonth) ||
      !Number.isFinite(item.avgInputTokens) ||
      !Number.isFinite(item.avgOutputTokens) ||
      !Number.isFinite(item.repeatedPrefixPct) ||
      !Number.isFinite(item.batchablePct)
  );

  if (!hasNonFiniteNumeric) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextWorkloads));
      lastSavedAt = new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
    } catch {
      storageError = "Unable to save changes to browser LocalStorage.";
    }
  }

  clientSnapshot = {
    isHydrated: true,
    workloads: nextWorkloads,
    errorsById: nextErrors,
    storageError,
    lastSavedAt,
    version: bumpVersion ? prev.version + 1 : prev.version,
  };
  emitChange();
}

export function useWorkloads() {
  const snapshot = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot
  );

  const addWorkload = useCallback(() => {
    const current = getClientSnapshot().workloads;
    commitSnapshot([...current, createDefaultWorkload(current.length + 1)]);
  }, []);

  const removeWorkload = useCallback((id: string) => {
    const current = getClientSnapshot().workloads;
    commitSnapshot(current.filter((item) => item.id !== id));
  }, []);

  const replaceWorkloads = useCallback((nextWorkloads: WorkloadEntry[]) => {
    commitSnapshot(nextWorkloads, true);
  }, []);

  const updateWorkload = useCallback(
    <K extends keyof WorkloadEntry>(
      id: string,
      field: K,
      value: WorkloadEntry[K]
    ) => {
      const current = getClientSnapshot().workloads;
      const nextList = current.map((item) => {
        if (item.id !== id) return item;
        const updated: WorkloadEntry = { ...item, [field]: value };

        // Clear AI-inferred indicator once user manually edits the field
        if (updated.inferredFields && field in updated.inferredFields) {
          const nextInferred = { ...updated.inferredFields };
          delete nextInferred[field as ExtractableFieldKey];
          updated.inferredFields = nextInferred;
        }

        // Keep model selection synchronized when provider changes
        if (field === "providerId") {
          updated.modelId = getDefaultModelId(value as WorkloadEntry["providerId"]);
        }
        return updated;
      });
      commitSnapshot(nextList);
    },
    []
  );

  const validateAll = useCallback((): boolean => {
    const prev = getClientSnapshot();
    const validationErrors = validateAllWorkloads(prev.workloads);
    clientSnapshot = { ...prev, errorsById: validationErrors };
    emitChange();
    return Object.keys(validationErrors).length === 0 && prev.workloads.length > 0;
  }, []);

  const resetWorkloads = useCallback(() => {
    commitSnapshot([createDefaultWorkload(1)], true);
  }, []);

  return {
    workloads: snapshot.workloads,
    isHydrated: snapshot.isHydrated,
    storageError: snapshot.storageError,
    lastSavedAt: snapshot.lastSavedAt,
    errorsById: snapshot.errorsById,
    resetVersion: snapshot.version,
    addWorkload,
    removeWorkload,
    replaceWorkloads,
    updateWorkload,
    validateAll,
    resetWorkloads,
  };
}
