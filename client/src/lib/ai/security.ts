/**
 * Server-side security, rate limiting, and daily $5 LLM API spend cap controls.
 *
 * Concurrency guarantee:
 * `reserveDailyBudget` executes synchronously in the single Node.js event loop
 * before any `await`, so concurrent requests cannot race past the daily cap.
 * After the LLM call settles, `settleBudgetReservation` reconciles the actual
 * estimated cost (or releases the reservation on upstream failure).
 */

export const DAILY_SPEND_CAP_USD = 5.0;
export const ESTIMATED_MAX_REQUEST_COST_USD = 0.05;
export const RATE_LIMIT_MAX_REQUESTS = 10;
export const RATE_LIMIT_WINDOW_MS = 60_000;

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

function getUtcDateKey(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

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

export function getClientIdentifier(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return headers.get("x-real-ip")?.trim() || "local-client";
}

export function checkRateLimit(clientId: string, nowMs = Date.now()): {
  allowed: boolean;
  retryAfterSeconds: number;
} {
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
  rollDateIfNeeded();
  usageState.reservedUsd = Math.max(
    0,
    usageState.reservedUsd - reservation.reservedUsd
  );
  const safeActual = Math.max(0, Number.isFinite(actualCostUsd) ? actualCostUsd : 0);
  usageState.committedUsd += safeActual;
}

export function releaseBudgetReservation(reservation: BudgetReservation): void {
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
