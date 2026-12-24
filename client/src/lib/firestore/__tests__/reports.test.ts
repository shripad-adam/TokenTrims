import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SavedReport } from "@/lib/firestore/reportTypes";
import type { WorkloadEntry } from "@/types/workload";

const store = new Map<string, SavedReport>();

vi.mock("firebase/firestore", async () => {
  return {
    collection: (_db: unknown, name: string) => ({ name }),
    doc: (col: { name: string }, id: string) => ({ col: col.name, id }),
    where: (field: string, _op: string, value: unknown) => ({ field, value }),
    limit: (n: number) => ({ limit: n }),
    query: (
      col: { name: string },
      ...clauses: Array<{ field?: keyof SavedReport; value?: unknown; limit?: number }>
    ) => ({
      col,
      filters: clauses.filter(
        (c): c is { field: keyof SavedReport; value: unknown } =>
          typeof c.field === "string"
      ),
    }),
    serverTimestamp: () => "SERVER_TIMESTAMP",
    setDoc: async (ref: { id: string }, data: SavedReport) => {
      store.set(ref.id, data);
    },
    getDocs: async (q: {
      filters: Array<{ field: keyof SavedReport; value: unknown }>;
    }) => {
      const matches = Array.from(store.values()).filter((doc) =>
        q.filters.every((f) => doc[f.field] === f.value)
      );
      return {
        empty: matches.length === 0,
        docs: matches.map((d) => ({ data: () => d })),
      };
    },
    updateDoc: async (ref: { id: string }, patch: Partial<SavedReport>) => {
      const prev = store.get(ref.id);
      if (prev) store.set(ref.id, { ...prev, ...patch });
    },
  };
});

import {
  buildReportDocument,
  getReportByPublicId,
  isValidPublicId,
  saveReport,
} from "@/lib/firestore/index";

const fakeDb = {} as Parameters<typeof saveReport>[2];

const sampleWorkload: WorkloadEntry = {
  id: "wl-fb-1",
  label: "RAG Support Bot",
  providerId: "openai",
  modelId: "gpt-6.3-astra",
  requestsPerMonth: 25_000,
  avgInputTokens: 2_000,
  avgOutputTokens: 400,
  taskType: "rag-qa",
  qualityRequirement: "good-enough-is-fine",
  repeatedPrefixPct: 60,
  batchablePct: 0,
};

describe("Firebase Report Storage", () => {
  beforeEach(() => {
    store.clear();
  });

  it("saves a report deterministically and prevents duplicate creation", async () => {
    const first = await saveReport([sampleWorkload], { isPublic: true }, fakeDb);
    expect(first.ok).toBe(true);
    expect(first.deduplicated).toBe(false);
    expect(first.reportId.startsWith("rpt_")).toBe(true);
    expect(isValidPublicId(first.publicId)).toBe(true);

    const second = await saveReport([sampleWorkload], { isPublic: true }, fakeDb);
    expect(second.deduplicated).toBe(true);
    expect(second.reportId).toBe(first.reportId);
    expect(store.size).toBe(1);
  });

  it("retrieves a public non-expired report without leaking internal reportId", async () => {
    const saved = await saveReport([sampleWorkload], { isPublic: true }, fakeDb);
    const lookup = await getReportByPublicId(saved.publicId, fakeDb);

    expect(lookup.ok).toBe(true);
    if (!lookup.ok) return;
    expect(lookup.report.publicId).toBe(saved.publicId);
    expect("reportId" in lookup.report).toBe(false);
    expect("originalWorkloads" in lookup.report).toBe(false);
    expect(lookup.report.annualSavings).toBeCloseTo(
      lookup.report.monthlySavings * 12,
      3
    );
  });

  it("rejects invalid and missing public report identifiers", async () => {
    const invalid = await getReportByPublicId("bad", fakeDb);
    expect(invalid.ok).toBe(false);
    if (!invalid.ok) expect(invalid.code).toBe("invalid_id");

    const missing = await getReportByPublicId("missing_public_id_12345678", fakeDb);
    expect(missing.ok).toBe(false);
    if (!missing.ok) expect(missing.code).toBe("not_found");
  });

  it("blocks access to private reports and expired reports", async () => {
    const privateSave = await saveReport([sampleWorkload], { isPublic: false }, fakeDb);
    const privateLookup = await getReportByPublicId(privateSave.publicId, fakeDb);
    expect(privateLookup.ok).toBe(false);
    if (!privateLookup.ok) {
      expect(["private", "not_found"]).toContain(privateLookup.code);
    }

    const { report } = buildReportDocument([sampleWorkload], { isPublic: true });
    report.expiresAt = new Date(Date.now() - 60_000).toISOString();
    store.set(report.reportId, report);

    const expiredLookup = await getReportByPublicId(report.publicId, fakeDb);
    expect(expiredLookup.ok).toBe(false);
    if (!expiredLookup.ok) expect(expiredLookup.code).toBe("expired");
  });
});
