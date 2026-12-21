import { getApp, getApps, initializeApp, type FirebaseApp, type FirebaseOptions } from "firebase/app";
import { getFirestore, type Firestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
} as const;

const REQUIRED_ENV_KEYS = [
  ["apiKey", "NEXT_PUBLIC_FIREBASE_API_KEY"],
  ["authDomain", "NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN"],
  ["projectId", "NEXT_PUBLIC_FIREBASE_PROJECT_ID"],
  ["storageBucket", "NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET"],
  ["messagingSenderId", "NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID"],
  ["appId", "NEXT_PUBLIC_FIREBASE_APP_ID"],
] as const;

function isConfiguredValue(value: string | undefined): value is string {
  if (!value) return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  return !trimmed.startsWith("your_");
}

export const missingFirebaseEnvVars: string[] = REQUIRED_ENV_KEYS.filter(
  ([configKey]) => !isConfiguredValue(firebaseConfig[configKey])
).map(([, envKey]) => envKey);

export const isFirebaseConfigured = missingFirebaseEnvVars.length === 0;

let cachedApp: FirebaseApp | null = null;
let cachedDb: Firestore | null = null;

/**
 * Returns the singleton Firebase app instance when all required
 * NEXT_PUBLIC_FIREBASE_* environment variables are configured.
 * Returns null gracefully when unconfigured so SSR/build never crash.
 */
export function getFirebaseApp(): FirebaseApp | null {
  if (cachedApp) return cachedApp;
  if (!isFirebaseConfigured) return null;

  try {
    cachedApp =
      getApps().length > 0
        ? getApp()
        : initializeApp(firebaseConfig as FirebaseOptions);
    return cachedApp;
  } catch (error) {
    if (process.env.NODE_ENV === "development") {
      console.warn("[TokenTrims] Failed to initialize Firebase app:", error);
    }
    return null;
  }
}

/**
 * Returns the singleton Firestore instance when Firebase is configured.
 * Returns null gracefully when environment variables are missing.
 */
export function getFirestoreInstance(): Firestore | null {
  if (cachedDb) return cachedDb;
  const app = getFirebaseApp();
  if (!app) return null;

  try {
    cachedDb = getFirestore(app);
    return cachedDb;
  } catch (error) {
    if (process.env.NODE_ENV === "development") {
      console.warn("[TokenTrims] Failed to initialize Firestore:", error);
    }
    return null;
  }
}

// Reusable singleton exports (null when env vars are not yet provided)
export const firebaseApp: FirebaseApp | null = getFirebaseApp();
export const db: Firestore | null = getFirestoreInstance();
