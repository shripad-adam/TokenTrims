import {
  getSharedSecurityStore,
  type RateLimitResult,
} from "@/lib/security/sharedStore";

export const EMAIL_RATE_LIMIT_MAX = 5;
export const EMAIL_RATE_LIMIT_WINDOW_MS = 10 * 60_000; // 10 minutes
export const EMAIL_DUP_WINDOW_MS = 5 * 60_000; // 5 minutes

// ============================================================================
// Production async shared-store helpers (used by /api/send-report)
// ============================================================================

export async function checkEmailRateLimitAsync(
  clientId: string,
  nowMs = Date.now()
): Promise<RateLimitResult> {
  return getSharedSecurityStore().checkRateLimit(
    `email:${clientId}`,
    EMAIL_RATE_LIMIT_MAX,
    EMAIL_RATE_LIMIT_WINDOW_MS,
    nowMs
  );
}

export async function acquireEmailDuplicateLockAsync(
  email: string,
  reportKey: string,
  nowMs = Date.now()
): Promise<boolean> {
  const key = `email:${email.toLowerCase()}::${reportKey}`;
  return getSharedSecurityStore().acquireDuplicateLock(
    key,
    EMAIL_DUP_WINDOW_MS,
    nowMs
  );
}

export async function releaseEmailDuplicateLockAsync(
  email: string,
  reportKey: string
): Promise<void> {
  const key = `email:${email.toLowerCase()}::${reportKey}`;
  return getSharedSecurityStore().releaseDuplicateLock(key);
}

// ============================================================================
// Synchronous unit-test helpers (preserved for existing test suite)
// ============================================================================

const ipBuckets = new Map<string, number[]>();
const recentDeliveries = new Map<string, number>();

export function checkEmailRateLimit(
  clientId: string,
  nowMs = Date.now()
): RateLimitResult {
  const cutoff = nowMs - EMAIL_RATE_LIMIT_WINDOW_MS;
  const timestamps = (ipBuckets.get(clientId) ?? []).filter((t) => t > cutoff);

  if (timestamps.length >= EMAIL_RATE_LIMIT_MAX) {
    const oldest = timestamps[0] ?? nowMs;
    ipBuckets.set(clientId, timestamps);
    return {
      allowed: false,
      retryAfterSeconds: Math.max(
        1,
        Math.ceil((oldest + EMAIL_RATE_LIMIT_WINDOW_MS - nowMs) / 1000)
      ),
    };
  }

  timestamps.push(nowMs);
  ipBuckets.set(clientId, timestamps);
  return { allowed: true, retryAfterSeconds: 0 };
}

export function isDuplicateEmailSubmission(
  email: string,
  reportKey: string,
  nowMs = Date.now()
): boolean {
  const key = `${email.toLowerCase()}::${reportKey}`;
  const lastSent = recentDeliveries.get(key);
  if (lastSent && nowMs - lastSent < EMAIL_DUP_WINDOW_MS) {
    return true;
  }
  return false;
}

export function recordEmailSubmission(
  email: string,
  reportKey: string,
  nowMs = Date.now()
): void {
  const key = `${email.toLowerCase()}::${reportKey}`;
  recentDeliveries.set(key, nowMs);
}

export function __resetEmailSecurityForTests(): void {
  ipBuckets.clear();
  recentDeliveries.clear();
}
