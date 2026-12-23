import { doc, serverTimestamp, updateDoc, type Firestore } from "firebase/firestore";
import { getCollectionRef } from "@/lib/firestore";
import { REPORTS_COLLECTION, type SavedReport } from "./reportTypes";

export interface UpdateReportPatch {
  reportTitle?: string;
  isPublic?: boolean;
}

/**
 * Updates allowed mutable fields on a report document.
 * Intended strictly for trusted server-side workflows.
 */
export async function updateReport(
  reportId: string,
  patch: UpdateReportPatch,
  firestoreOverride?: Firestore | null
): Promise<{ ok: boolean; updatedFields: string[] }> {
  if (!reportId || !reportId.startsWith("rpt_")) {
    throw new Error("Invalid report identifier.");
  }

  const colRef = getCollectionRef<SavedReport>(
    REPORTS_COLLECTION,
    firestoreOverride
  );
  if (!colRef) {
    throw new Error("Firebase Firestore is not configured.");
  }

  const allowedUpdate: Record<string, unknown> = {};
  const updatedFields: string[] = [];

  if (typeof patch.reportTitle === "string") {
    const trimmed = patch.reportTitle.trim().slice(0, 120);
    if (trimmed.length > 0) {
      allowedUpdate.reportTitle = trimmed;
      updatedFields.push("reportTitle");
    }
  }

  if (typeof patch.isPublic === "boolean") {
    allowedUpdate.isPublic = patch.isPublic;
    updatedFields.push("isPublic");
  }

  if (updatedFields.length === 0) {
    return { ok: true, updatedFields: [] };
  }

  allowedUpdate.updatedAt = new Date().toISOString();
  allowedUpdate.updatedAtServer = serverTimestamp();

  const ref = doc(colRef, reportId);
  await updateDoc(ref, allowedUpdate);

  return { ok: true, updatedFields };
}
