import { env } from "./env";

/**
 * Planned server-side Firebase integration placeholder.
 *
 * Day 1 uses the Firebase Web SDK inside `client/` for configuration only.
 * Server-side Firestore writes (e.g., saved optimization reports and leads)
 * will be wired through Firebase Admin SDK in subsequent development days.
 */
export interface ServerFirebaseStatus {
  projectIdConfigured: boolean;
  adminSdkInitialized: boolean;
}

export function getServerFirebaseStatus(): ServerFirebaseStatus {
  return {
    projectIdConfigured: env.isFirebaseProjectConfigured,
    adminSdkInitialized: false,
  };
}
