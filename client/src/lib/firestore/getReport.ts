import {
  getDocs,
  limit,
  query,
  where,
  type Firestore,
} from "firebase/firestore";
import { getCollectionRef } from "@/lib/firestore";
import {
  REPORTS_COLLECTION,
  type ReportLookupResult,
  type SavedReport,
} from "./reportTypes";
import { toPublicReportDTO } from "./saveReport";

const PUBLIC_ID_PATTERN = /^[A-Za-z0-9_-]{16,64}$/;

export function isValidPublicId(publicId: string): boolean {
  return typeof publicId === "string" && PUBLIC_ID_PATTERN.test(publicId.trim());
}

/**
 * Safely retrieves a report by its unpredictable `publicId`.
 * Enforces:
 * 1. Format validation (`invalid_id`)
 * 2. Existence check (`not_found`)
 * 3. Explicit public flag (`private`)
 * 4. Expiration check (`expired`)
 * Never exposes internal `reportId` or `originalWorkloads` metadata.
 */
export async function getReportByPublicId(
  publicId: string,
  firestoreOverride?: Firestore | null,
  nowMs?: number
): Promise<ReportLookupResult> {
  const trimmed = publicId?.trim() ?? "";

  if (!isValidPublicId(trimmed)) {
    return {
      ok: false,
      code: "invalid_id",
      message: "The report link format is invalid.",
    };
  }

  const colRef = getCollectionRef<SavedReport>(
    REPORTS_COLLECTION,
    firestoreOverride
  );
  if (!colRef) {
    return {
      ok: false,
      code: "unconfigured",
      message:
        "Report storage is not configured on this server yet. Please configure Firebase environment variables.",
    };
  }

  try {
    // Include `where("isPublic", "==", true)` so Firestore security rules
    // (which are not filters) can prove the query only accesses public reports.
    const q = query(
      colRef,
      where("publicId", "==", trimmed),
      where("isPublic", "==", true),
      limit(1)
    );
    const snapshot = await getDocs(q);

    if (snapshot.empty) {
      return {
        ok: false,
        code: "not_found",
        message: "This optimization report could not be found or is private.",
      };
    }

    const report = snapshot.docs[0]!.data();

    if (!report.isPublic) {
      return {
        ok: false,
        code: "private",
        message: "This report is private and cannot be viewed via a public link.",
      };
    }

    const expiresMs = Date.parse(report.expiresAt);
    const currentMs = nowMs ?? Date.now();
    if (Number.isFinite(expiresMs) && expiresMs <= currentMs) {
      return {
        ok: false,
        code: "expired",
        message: "This shared report link has expired. Run a new analysis to generate a fresh report.",
      };
    }

    return {
      ok: true,
      report: toPublicReportDTO(report),
    };
  } catch (error) {
    const code =
      typeof error === "object" && error !== null && "code" in error
        ? String((error as { code?: unknown }).code)
        : "unknown";

    if (code === "permission-denied") {
      return {
        ok: false,
        code: "error",
        message:
          "Firestore denied read access to this report (permission-denied). Make sure the updated firestore.rules are published in Firebase Console.",
      };
    }

    return {
      ok: false,
      code: "error",
      message: `Unable to load this report right now (${code}). Please try again shortly.`,
    };
  }
}
