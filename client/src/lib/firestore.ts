import { collection, type CollectionReference, type DocumentData, type Firestore } from "firebase/firestore";
import { getFirestoreInstance, isFirebaseConfigured, missingFirebaseEnvVars } from "./firebase";

/**
 * Planned Firestore collection names for upcoming TokenTrims features.
 * Day 1 establishes the typed architecture without performing public writes.
 */
export const FIRESTORE_COLLECTIONS = {
  REPORTS: "optimizationReports",
  SAVED_REPORTS: "reports",
  LEADS: "leads",
} as const;

export type FirestoreCollectionName =
  (typeof FIRESTORE_COLLECTIONS)[keyof typeof FIRESTORE_COLLECTIONS];

export interface FirestoreStatus {
  configured: boolean;
  ready: boolean;
  missingEnvVars: string[];
}

export function getFirestoreStatus(): FirestoreStatus {
  const instance = getFirestoreInstance();
  return {
    configured: isFirebaseConfigured,
    ready: instance !== null,
    missingEnvVars: missingFirebaseEnvVars,
  };
}

/**
 * Returns a typed Firestore collection reference when Firebase is configured,
 * or null if environment variables are missing.
 */
export function getCollectionRef<T extends DocumentData = DocumentData>(
  name: FirestoreCollectionName,
  instance?: Firestore | null
): CollectionReference<T> | null {
  const firestore = instance ?? getFirestoreInstance();
  if (!firestore) return null;
  return collection(firestore, name) as CollectionReference<T>;
}

/**
 * Convenience accessor for the planned reports collection.
 * No write operations are exposed on Day 1.
 */
export function getReportsCollectionRef(): CollectionReference<DocumentData> | null {
  return getCollectionRef(FIRESTORE_COLLECTIONS.REPORTS);
}

/**
 * Convenience accessor for the planned leads collection.
 * No write operations are exposed on Day 1.
 */
export function getLeadsCollectionRef(): CollectionReference<DocumentData> | null {
  return getCollectionRef(FIRESTORE_COLLECTIONS.LEADS);
}
