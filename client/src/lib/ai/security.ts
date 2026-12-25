import {
  DAILY_SPEND_CAP_USD,
  ESTIMATED_MAX_REQUEST_COST_USD,
  SecurityStoreUnavailableError,
  getSharedSecurityStore,
  getUtcDateKey,
  type BudgetReservation as SharedBudgetReservation,
  type BudgetReserveResult,
  type DailyBudgetSnapshot,
  type RateLimitResult,
} from "@/lib/security/sharedStore";

/**
 * Server-side security, rate limiting, and daily $5 LLM API spend cap controls.
 *
 * Production routes (`/api/extract`) use the `*Async` functions backed by
 * `SharedSecurityStore` (Upstash Redis REST with atomic Lua scripts in production,
 * failing closed with HTTP 503 if unconfigured).
 */

export { DAILY_SPEND_CAP_USD, ESTIMATED_MAX_REQUEST_COST_USD, SecurityStoreUnavailableError };
export const RATE_LIMIT_MAX_REQUESTS = 10;
export const RATE_LIMIT_WINDOW_MS = 60_000;

export function getClientIdentifier(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return headers.get("x-real-ip")?.trim() || "local-client";
}

// ============================================================================
// Production async shared-store helpers (used by /api/extract)
// ============================================================================

export async function checkAiRateLimitAsync(
  clientId: string,
  nowMs = Date.now()
): Promise<RateLimitResult> {
  return getSharedSecurityStore().checkRateLimit(
    `ai:${clientId}`,
    RATE_LIMIT_MAX_REQUESTS,
    RATE_LIMIT_WINDOW_MS,
    nowMs
  );
}

export async function reserveDailyBudgetAsync(
  amountUsd = ESTIMATED_MAX_REQUEST_COST_USD
): Promise<BudgetReserveResult> {
  return getSharedSecurityStore().reserveBudget(
    getUtcDateKey(),
    amountUsd,
    DAILY_SPEND_CAP_USD
  );
}

export async function settleBudgetReservationAsync(
  reservation: SharedBudgetReservation,
  actualCostUsd: number
): Promise<{ applied: boolean }> {
  return getSharedSecurityStore().settleBudget(reservation, actualCostUsd);
}

export async function releaseBudgetReservationAsync(
  reservation: SharedBudgetReservation
): Promise<{ applied: boolean }> {
  return getSharedSecurityStore().releaseBudget(reservation);
}

export async function getDailyUsageSnapshotAsync(): Promise<DailyBudgetSnapshot> {
  return getSharedSecurityStore().getDailyBudgetSnapshot(
    getUtcDateKey(),
    DAILY_SPEND_CAP_USD
  );
}

// ============================================================================
// Synchronous unit-test/local helpers (preserved for existing test suite)
// ============================================================================

interface RateLimitBucket {
  timestamps: number[];
}

interface DailyUsageState {
  dateKey: string;
  committedUsd: number;
  reservedUsd: number;
  requestCount: number;
}

const rateBuckets = new Map<string, RateLimitBucket>();

let usageState: DailyUsageState = {
  dateKey: getUtcDateKey(),
  committedUsd: 0,
  reservedUsd: 0,
  requestCount: 0,
};

function rollDateIfNeeded() {
  const today = getUtcDateKey();
  if (usageState.dateKey !== today) {
    usageState = {
      dateKey: today,
      committedUsd: 0,
      reservedUsd: 0,
      requestCount: 0,
    };
  }
}

export function checkRateLimit(clientId: string, nowMs = Date.now()): RateLimitResult {
  const bucket = rateBuckets.get(clientId) ?? { timestamps: [] };
  const cutoff = nowMs - RATE_LIMIT_WINDOW_MS;
  bucket.timestamps = bucket.timestamps.filter((t) => t > cutoff);

  if (bucket.timestamps.length >= RATE_LIMIT_MAX_REQUESTS) {
    const oldest = bucket.timestamps[0] ?? nowMs;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + RATE_LIMIT_WINDOW_MS - nowMs) / 1000)
    );
    rateBuckets.set(clientId, bucket);
    return { allowed: false, retryAfterSeconds };
  }

  bucket.timestamps.push(nowMs);
  rateBuckets.set(clientId, bucket);
  return { allowed: true, retryAfterSeconds: 0 };
}

export interface BudgetReservation {
  id: string;
  reservedUsd: number;
}

const settledIds = new Set<string>();

export function reserveDailyBudget(
  amountUsd = ESTIMATED_MAX_REQUEST_COST_USD
): { allowed: true; reservation: BudgetReservation } | { allowed: false; remainingUsd: number } {
  rollDateIfNeeded();
  const projectedTotal = usageState.committedUsd + usageState.reservedUsd + amountUsd;

  if (projectedTotal > DAILY_SPEND_CAP_USD) {
    return {
      allowed: false,
      remainingUsd: Math.max(
        0,
        DAILY_SPEND_CAP_USD - (usageState.committedUsd + usageState.reservedUsd)
      ),
    };
  }

  usageState.reservedUsd += amountUsd;
  usageState.requestCount += 1;

  return {
    allowed: true,
    reservation: {
      id: `res-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      reservedUsd: amountUsd,
    },
  };
}

export function settleBudgetReservation(
  reservation: BudgetReservation,
  actualCostUsd: number
): void {
  if (settledIds.has(reservation.id)) return;
  settledIds.add(reservation.id);
  rollDateIfNeeded();
  usageState.reservedUsd = Math.max(
    0,
    usageState.reservedUsd - reservation.reservedUsd
  );
  const safeActual = Math.max(0, Number.isFinite(actualCostUsd) ? actualCostUsd : 0);
  usageState.committedUsd += safeActual;
}

export function releaseBudgetReservation(reservation: BudgetReservation): void {
  if (settledIds.has(reservation.id)) return;
  settledIds.add(reservation.id);
  rollDateIfNeeded();
  usageState.reservedUsd = Math.max(
    0,
    usageState.reservedUsd - reservation.reservedUsd
  );
}

export function getDailyUsageSnapshot(): DailyUsageState & { capUsd: number; remainingUsd: number } {
  rollDateIfNeeded();
  return {
    ...usageState,
    capUsd: DAILY_SPEND_CAP_USD,
    remainingUsd: Math.max(
      0,
      DAILY_SPEND_CAP_USD - (usageState.committedUsd + usageState.reservedUsd)
    ),
  };
}

/** Test-only helper to reset in-memory limiter and budget state between tests. */
export function __resetSecurityStateForTests(): void {
  rateBuckets.clear();
  settledIds.clear();
  usageState = {
    dateKey: getUtcDateKey(),
    committedUsd: 0,
    reservedUsd: 0,
    requestCount: 0,
  };
}

/**
 * Strips any accidental markdown code fences from an LLM response before JSON parsing.
 */
export function extractJsonString(rawContent: string): string {
  const trimmed = rawContent.trim();
  const fencedMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fencedMatch?.[1]) {
    return fencedMatch[1].trim();
  }
  return trimmed;
}
