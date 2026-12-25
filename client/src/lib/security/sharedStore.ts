/**
 * Shared persistent security store for TokenTrims serverless API routes.
 *
 * Production behavior:
 * - Uses Upstash Redis REST API (`UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`)
 *   with atomic Lua scripts so concurrent Vercel instances share one source of truth
 *   for the daily $5.00 LLM spend cap, AI/email rate limits, and duplicate email locks.
 * - Fails closed in production (`SecurityStoreUnavailableError`) if Upstash Redis
 *   credentials are missing or unreachable — NEVER silently falls back to an
 *   insecure process-local Map in production.
 *
 * Local development / test behavior:
 * - Uses an atomic in-memory store when `NODE_ENV !== "production"` (and no Upstash
 *   credentials are configured), so local workflows and Vitest suites run cleanly.
 */

export const DAILY_SPEND_CAP_USD = 5.0;
export const DAILY_SPEND_CAP_MICRO_USD = 5_000_000; // exact integer math (1e-6 USD)
export const ESTIMATED_MAX_REQUEST_COST_USD = 0.05;

export interface BudgetReservation {
  id: string;
  dateKey: string;
  reservedUsd: number;
  reservedMicroUsd: number;
}

export type BudgetReserveResult =
  | { allowed: true; reservation: BudgetReservation; remainingUsd: number }
  | { allowed: false; remainingUsd: number };

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
}

export interface DailyBudgetSnapshot {
  dateKey: string;
  committedUsd: number;
  reservedUsd: number;
  requestCount: number;
  capUsd: number;
  remainingUsd: number;
}

export interface SharedSecurityStore {
  readonly backend: "upstash-redis" | "in-memory";
  checkRateLimit(
    bucketKey: string,
    maxRequests: number,
    windowMs: number,
    nowMs?: number
  ): Promise<RateLimitResult>;
  reserveBudget(
    dateKey: string,
    amountUsd: number,
    capUsd?: number
  ): Promise<BudgetReserveResult>;
  settleBudget(
    reservation: BudgetReservation,
    actualCostUsd: number
  ): Promise<{ applied: boolean }>;
  releaseBudget(
    reservation: BudgetReservation
  ): Promise<{ applied: boolean }>;
  getDailyBudgetSnapshot(
    dateKey: string,
    capUsd?: number
  ): Promise<DailyBudgetSnapshot>;
  acquireDuplicateLock(
    key: string,
    ttlMs: number,
    nowMs?: number
  ): Promise<boolean>;
  isDuplicateLocked(key: string, nowMs?: number): Promise<boolean>;
  releaseDuplicateLock(key: string): Promise<void>;
}

export class SecurityStoreUnavailableError extends Error {
  readonly code = "SECURITY_STORE_NOT_CONFIGURED";
  constructor(message: string) {
    super(message);
    this.name = "SecurityStoreUnavailableError";
  }
}

export function getUtcDateKey(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

function toMicroUsd(amountUsd: number): number {
  if (!Number.isFinite(amountUsd) || amountUsd <= 0) return 0;
  return Math.round(amountUsd * 1_000_000);
}

function fromMicroUsd(microUsd: number): number {
  return Math.round(microUsd) / 1_000_000;
}

function generateReservationId(): string {
  const bytes = new Uint8Array(10);
  globalThis.crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `res_${Date.now()}_${hex}`;
}

/**
 * Creates an in-memory shared security store.
 * Also exported for unit tests simulating multiple serverless instances sharing
 * one persistent backing store.
 */
export function createInMemorySharedStore(): SharedSecurityStore {
  const rateBuckets = new Map<string, number[]>();
  const budgets = new Map<
    string,
    { committedMicro: number; reservedMicro: number; requestCount: number }
  >();
  const reservations = new Map<
    string,
    { dateKey: string; reservedMicro: number; status: "reserved" | "settled" | "released" }
  >();
  const dupLocks = new Map<string, number>(); // key -> expiresAtMs

  function getOrCreateDay(dateKey: string) {
    let day = budgets.get(dateKey);
    if (!day) {
      day = { committedMicro: 0, reservedMicro: 0, requestCount: 0 };
      budgets.set(dateKey, day);
    }
    return day;
  }

  return {
    backend: "in-memory",

    async checkRateLimit(bucketKey, maxRequests, windowMs, nowMs = Date.now()) {
      const cutoff = nowMs - windowMs;
      const timestamps = (rateBuckets.get(bucketKey) ?? []).filter((t) => t > cutoff);

      if (timestamps.length >= maxRequests) {
        const oldest = timestamps[0] ?? nowMs;
        rateBuckets.set(bucketKey, timestamps);
        return {
          allowed: false,
          retryAfterSeconds: Math.max(1, Math.ceil((oldest + windowMs - nowMs) / 1000)),
        };
      }

      timestamps.push(nowMs);
      rateBuckets.set(bucketKey, timestamps);
      return { allowed: true, retryAfterSeconds: 0 };
    },

    async reserveBudget(dateKey, amountUsd, capUsd = DAILY_SPEND_CAP_USD) {
      const capMicro = toMicroUsd(capUsd);
      const amountMicro = toMicroUsd(amountUsd);
      const day = getOrCreateDay(dateKey);

      if (day.committedMicro + day.reservedMicro + amountMicro > capMicro) {
        return {
          allowed: false,
          remainingUsd: fromMicroUsd(
            Math.max(0, capMicro - day.committedMicro - day.reservedMicro)
          ),
        };
      }

      const id = generateReservationId();
      day.reservedMicro += amountMicro;
      day.requestCount += 1;
      reservations.set(id, {
        dateKey,
        reservedMicro: amountMicro,
        status: "reserved",
      });

      return {
        allowed: true,
        reservation: {
          id,
          dateKey,
          reservedUsd: fromMicroUsd(amountMicro),
          reservedMicroUsd: amountMicro,
        },
        remainingUsd: fromMicroUsd(
          Math.max(0, capMicro - day.committedMicro - day.reservedMicro)
        ),
      };
    },

    async settleBudget(reservation, actualCostUsd) {
      const record = reservations.get(reservation.id);
      if (!record || record.status !== "reserved") {
        // Idempotent guard: ignore duplicate settlement or settlement after release
        return { applied: false };
      }

      record.status = "settled";
      const day = getOrCreateDay(record.dateKey);
      const actualMicro = toMicroUsd(actualCostUsd);
      day.reservedMicro = Math.max(0, day.reservedMicro - record.reservedMicro);
      day.committedMicro += actualMicro;
      return { applied: true };
    },

    async releaseBudget(reservation) {
      const record = reservations.get(reservation.id);
      if (!record || record.status !== "reserved") {
        // Idempotent guard: ignore duplicate release or release after settlement
        return { applied: false };
      }

      record.status = "released";
      const day = getOrCreateDay(record.dateKey);
      day.reservedMicro = Math.max(0, day.reservedMicro - record.reservedMicro);
      return { applied: true };
    },

    async getDailyBudgetSnapshot(dateKey, capUsd = DAILY_SPEND_CAP_USD) {
      const capMicro = toMicroUsd(capUsd);
      const day = getOrCreateDay(dateKey);
      return {
        dateKey,
        committedUsd: fromMicroUsd(day.committedMicro),
        reservedUsd: fromMicroUsd(day.reservedMicro),
        requestCount: day.requestCount,
        capUsd,
        remainingUsd: fromMicroUsd(
          Math.max(0, capMicro - day.committedMicro - day.reservedMicro)
        ),
      };
    },

    async acquireDuplicateLock(key, ttlMs, nowMs = Date.now()) {
      const existingExpiry = dupLocks.get(key);
      if (existingExpiry && existingExpiry > nowMs) {
        return false;
      }
      dupLocks.set(key, nowMs + ttlMs);
      return true;
    },

    async isDuplicateLocked(key, nowMs = Date.now()) {
      const existingExpiry = dupLocks.get(key);
      return Boolean(existingExpiry && existingExpiry > nowMs);
    },

    async releaseDuplicateLock(key) {
      dupLocks.delete(key);
    },
  };
}

/**
 * Creates a production-safe Upstash Redis REST store using atomic Lua scripts.
 * Zero extra npm dependencies required.
 */
export function createUpstashSharedStore(
  restUrl: string,
  restToken: string
): SharedSecurityStore {
  const baseUrl = restUrl.replace(/\/+$/, "");

  async function redisCommand<T = unknown>(args: (string | number)[]): Promise<T> {
    const response = await fetch(baseUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${restToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(args),
      cache: "no-store",
    });

    if (!response.ok) {
      throw new SecurityStoreUnavailableError(
        `Shared security store returned HTTP ${response.status}.`
      );
    }

    const payload = (await response.json()) as { result?: T; error?: string };
    if (payload.error) {
      throw new SecurityStoreUnavailableError(
        `Shared security store command error: ${payload.error}`
      );
    }
    return payload.result as T;
  }

  const RESERVE_SCRIPT = `
    local budgetKey = KEYS[1]
    local resKey = KEYS[2]
    local amount = tonumber(ARGV[1])
    local cap = tonumber(ARGV[2])
    local committed = tonumber(redis.call('HGET', budgetKey, 'committed') or '0')
    local reserved = tonumber(redis.call('HGET', budgetKey, 'reserved') or '0')
    if (committed + reserved + amount) > cap then
      return {0, math.max(0, cap - committed - reserved)}
    end
    redis.call('HINCRBY', budgetKey, 'reserved', amount)
    redis.call('HINCRBY', budgetKey, 'requests', 1)
    redis.call('EXPIRE', budgetKey, 172800)
    redis.call('HSET', resKey, 'status', 'reserved', 'reserved', amount, 'dateKey', ARGV[3])
    redis.call('EXPIRE', resKey, 3600)
    return {1, math.max(0, cap - committed - reserved - amount)}
  `;

  const SETTLE_SCRIPT = `
    local budgetKey = KEYS[1]
    local resKey = KEYS[2]
    local actual = tonumber(ARGV[1])
    local status = redis.call('HGET', resKey, 'status')
    if status ~= 'reserved' then
      return 0
    end
    local reserved = tonumber(redis.call('HGET', resKey, 'reserved') or '0')
    redis.call('HSET', resKey, 'status', 'settled')
    local curReserved = tonumber(redis.call('HGET', budgetKey, 'reserved') or '0')
    local nextReserved = math.max(0, curReserved - reserved)
    redis.call('HSET', budgetKey, 'reserved', nextReserved)
    redis.call('HINCRBY', budgetKey, 'committed', actual)
    redis.call('EXPIRE', budgetKey, 172800)
    return 1
  `;

  const RELEASE_SCRIPT = `
    local budgetKey = KEYS[1]
    local resKey = KEYS[2]
    local status = redis.call('HGET', resKey, 'status')
    if status ~= 'reserved' then
      return 0
    end
    local reserved = tonumber(redis.call('HGET', resKey, 'reserved') or '0')
    redis.call('HSET', resKey, 'status', 'released')
    local curReserved = tonumber(redis.call('HGET', budgetKey, 'reserved') or '0')
    local nextReserved = math.max(0, curReserved - reserved)
    redis.call('HSET', budgetKey, 'reserved', nextReserved)
    redis.call('EXPIRE', budgetKey, 172800)
    return 1
  `;

  const RATE_LIMIT_SCRIPT = `
    local key = KEYS[1]
    local maxReq = tonumber(ARGV[1])
    local windowSec = tonumber(ARGV[2])
    local count = redis.call('INCR', key)
    if count == 1 then
      redis.call('EXPIRE', key, windowSec)
    end
    if count > maxReq then
      local ttl = redis.call('TTL', key)
      if ttl < 1 then ttl = windowSec end
      return {0, ttl}
    end
    return {1, 0}
  `;

  return {
    backend: "upstash-redis",

    async checkRateLimit(bucketKey, maxRequests, windowMs) {
      const windowSec = Math.max(1, Math.ceil(windowMs / 1000));
      const res = await redisCommand<[number, number]>([
        "EVAL",
        RATE_LIMIT_SCRIPT,
        1,
        `tt:rl:${bucketKey}`,
        maxRequests,
        windowSec,
      ]);
      return {
        allowed: Number(res[0]) === 1,
        retryAfterSeconds: Math.max(0, Number(res[1] ?? 0)),
      };
    },

    async reserveBudget(dateKey, amountUsd, capUsd = DAILY_SPEND_CAP_USD) {
      const id = generateReservationId();
      const amountMicro = toMicroUsd(amountUsd);
      const capMicro = toMicroUsd(capUsd);
      const res = await redisCommand<[number, number]>([
        "EVAL",
        RESERVE_SCRIPT,
        2,
        `tt:budget:${dateKey}`,
        `tt:res:${id}`,
        amountMicro,
        capMicro,
        dateKey,
      ]);

      const allowed = Number(res[0]) === 1;
      const remainingUsd = fromMicroUsd(Math.max(0, Number(res[1] ?? 0)));
      if (!allowed) {
        return { allowed: false, remainingUsd };
      }

      return {
        allowed: true,
        reservation: {
          id,
          dateKey,
          reservedUsd: fromMicroUsd(amountMicro),
          reservedMicroUsd: amountMicro,
        },
        remainingUsd,
      };
    },

    async settleBudget(reservation, actualCostUsd) {
      const applied = await redisCommand<number>([
        "EVAL",
        SETTLE_SCRIPT,
        2,
        `tt:budget:${reservation.dateKey}`,
        `tt:res:${reservation.id}`,
        toMicroUsd(actualCostUsd),
      ]);
      return { applied: Number(applied) === 1 };
    },

    async releaseBudget(reservation) {
      const applied = await redisCommand<number>([
        "EVAL",
        RELEASE_SCRIPT,
        2,
        `tt:budget:${reservation.dateKey}`,
        `tt:res:${reservation.id}`,
      ]);
      return { applied: Number(applied) === 1 };
    },

    async getDailyBudgetSnapshot(dateKey, capUsd = DAILY_SPEND_CAP_USD) {
      const capMicro = toMicroUsd(capUsd);
      const raw = await redisCommand<string[]>(["HGETALL", `tt:budget:${dateKey}`]);
      const fields: Record<string, string> = {};
      if (Array.isArray(raw)) {
        for (let i = 0; i < raw.length; i += 2) {
          const k = raw[i];
          const v = raw[i + 1];
          if (typeof k === "string" && typeof v === "string") fields[k] = v;
        }
      }
      const committedMicro = Number(fields.committed ?? 0);
      const reservedMicro = Number(fields.reserved ?? 0);
      const requestCount = Number(fields.requests ?? 0);
      return {
        dateKey,
        committedUsd: fromMicroUsd(committedMicro),
        reservedUsd: fromMicroUsd(reservedMicro),
        requestCount,
        capUsd,
        remainingUsd: fromMicroUsd(
          Math.max(0, capMicro - committedMicro - reservedMicro)
        ),
      };
    },

    async acquireDuplicateLock(key, ttlMs) {
      const res = await redisCommand<string | null>([
        "SET",
        `tt:dup:${key}`,
        "1",
        "NX",
        "PX",
        Math.max(1000, Math.round(ttlMs)),
      ]);
      return res === "OK";
    },

    async isDuplicateLocked(key) {
      const res = await redisCommand<number>(["EXISTS", `tt:dup:${key}`]);
      return Number(res) > 0;
    },

    async releaseDuplicateLock(key) {
      await redisCommand<number>(["DEL", `tt:dup:${key}`]);
    },
  };
}

let devMemoryStore: SharedSecurityStore | null = null;
let overrideStoreForTests: SharedSecurityStore | null = null;

export function __setSecurityStoreForTests(
  store: SharedSecurityStore | null
): void {
  overrideStoreForTests = store;
}

/**
 * Resolves the active SharedSecurityStore.
 * - Uses Upstash Redis REST whenever `UPSTASH_REDIS_REST_URL` and
 *   `UPSTASH_REDIS_REST_TOKEN` are set.
 * - In `production`, throws `SecurityStoreUnavailableError` if Upstash Redis
 *   credentials are missing (fails closed; never falls back to local Map).
 * - In `development` / `test`, returns a local atomic in-memory store.
 */
export function getSharedSecurityStore(): SharedSecurityStore {
  if (overrideStoreForTests) {
    return overrideStoreForTests;
  }

  const upstashUrl = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();

  if (
    upstashUrl &&
    upstashToken &&
    !upstashUrl.startsWith("your_") &&
    !upstashToken.startsWith("your_")
  ) {
    return createUpstashSharedStore(upstashUrl, upstashToken);
  }

  if (process.env.NODE_ENV === "production") {
    throw new SecurityStoreUnavailableError(
      "Persistent shared security store is not configured. Set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN in production environment variables."
    );
  }

  if (!devMemoryStore) {
    devMemoryStore = createInMemorySharedStore();
  }
  return devMemoryStore;
}
