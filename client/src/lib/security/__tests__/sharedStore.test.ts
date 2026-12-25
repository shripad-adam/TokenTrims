import { afterEach, describe, expect, it } from "vitest";
import {
  DAILY_SPEND_CAP_USD,
  SecurityStoreUnavailableError,
  __setSecurityStoreForTests,
  createInMemorySharedStore,
  getSharedSecurityStore,
} from "@/lib/security/sharedStore";

describe("Persistent SharedSecurityStore", () => {
  afterEach(() => {
    __setSecurityStoreForTests(null);
  });

  it("handles concurrent budget reservations atomically and blocks exceeding the $5 cap", async () => {
    const store = createInMemorySharedStore();
    const dateKey = "2026-12-25";

    // Simulate 120 concurrent requests across serverless instances ($0.05 each = $6.00 > $5.00 cap)
    const results = await Promise.all(
      Array.from({ length: 120 }, () => store.reserveBudget(dateKey, 0.05, DAILY_SPEND_CAP_USD))
    );

    const allowed = results.filter((r) => r.allowed);
    const blocked = results.filter((r) => !r.allowed);

    expect(allowed).toHaveLength(100);
    expect(blocked).toHaveLength(20);

    const snapshot = await store.getDailyBudgetSnapshot(dateKey);
    expect(snapshot.reservedUsd).toBeCloseTo(5.0, 5);
    expect(snapshot.remainingUsd).toBeCloseTo(0, 5);
  });

  it("releases reservation on failure and settles actual cost on success", async () => {
    const store = createInMemorySharedStore();
    const dateKey = "2026-12-25";

    const failReq = await store.reserveBudget(dateKey, 1.0);
    expect(failReq.allowed).toBe(true);
    if (!failReq.allowed) return;

    const releaseRes = await store.releaseBudget(failReq.reservation);
    expect(releaseRes.applied).toBe(true);

    const afterRelease = await store.getDailyBudgetSnapshot(dateKey);
    expect(afterRelease.reservedUsd).toBe(0);
    expect(afterRelease.committedUsd).toBe(0);

    const okReq = await store.reserveBudget(dateKey, 1.0);
    expect(okReq.allowed).toBe(true);
    if (!okReq.allowed) return;

    const settleRes = await store.settleBudget(okReq.reservation, 0.03);
    expect(settleRes.applied).toBe(true);

    const afterSettle = await store.getDailyBudgetSnapshot(dateKey);
    expect(afterSettle.reservedUsd).toBe(0);
    expect(afterSettle.committedUsd).toBeCloseTo(0.03, 5);
    expect(afterSettle.remainingUsd).toBeCloseTo(4.97, 5);
  });

  it("protects against duplicate settlement or release (idempotency)", async () => {
    const store = createInMemorySharedStore();
    const dateKey = "2026-12-25";

    const r1 = await store.reserveBudget(dateKey, 2.0);
    expect(r1.allowed).toBe(true);
    if (!r1.allowed) return;

    expect((await store.settleBudget(r1.reservation, 0.5)).applied).toBe(true);
    // Second settle and subsequent release must be no-ops
    expect((await store.settleBudget(r1.reservation, 0.5)).applied).toBe(false);
    expect((await store.releaseBudget(r1.reservation)).applied).toBe(false);

    const snapshot = await store.getDailyBudgetSnapshot(dateKey);
    expect(snapshot.committedUsd).toBeCloseTo(0.5, 5);
    expect(snapshot.reservedUsd).toBe(0);
  });

  it("enforces rate limits across simulated serverless instances sharing one store", async () => {
    const sharedBackend = createInMemorySharedStore();
    // Both instanceA and instanceB point at the same backing store
    const instanceA = sharedBackend;
    const instanceB = sharedBackend;

    for (let i = 0; i < 3; i++) {
      expect((await instanceA.checkRateLimit("ai:user-1", 5, 60_000, 1000)).allowed).toBe(true);
    }
    for (let i = 0; i < 2; i++) {
      expect((await instanceB.checkRateLimit("ai:user-1", 5, 60_000, 1000)).allowed).toBe(true);
    }
    const blocked = await instanceA.checkRateLimit("ai:user-1", 5, 60_000, 1000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
  });

  it("enforces atomic duplicate email lock across concurrent requests", async () => {
    const store = createInMemorySharedStore();
    const results = await Promise.all([
      store.acquireDuplicateLock("email:a@b.com::rpt1", 300_000, 1000),
      store.acquireDuplicateLock("email:a@b.com::rpt1", 300_000, 1000),
    ]);
    expect(results.filter(Boolean)).toHaveLength(1);
    expect(await store.isDuplicateLocked("email:a@b.com::rpt1", 2000)).toBe(true);

    // Releasing lock on upstream failure allows retry
    await store.releaseDuplicateLock("email:a@b.com::rpt1");
    expect(await store.acquireDuplicateLock("email:a@b.com::rpt1", 300_000, 2000)).toBe(true);
  });

  it("fails closed in production when Upstash Redis credentials are missing", () => {
    const prevEnv = process.env.NODE_ENV;
    const prevUrl = process.env.UPSTASH_REDIS_REST_URL;
    const prevToken = process.env.UPSTASH_REDIS_REST_TOKEN;
    try {
      (process.env as Record<string, string | undefined>).NODE_ENV = "production";
      delete process.env.UPSTASH_REDIS_REST_URL;
      delete process.env.UPSTASH_REDIS_REST_TOKEN;
      expect(() => getSharedSecurityStore()).toThrow(SecurityStoreUnavailableError);
    } finally {
      (process.env as Record<string, string | undefined>).NODE_ENV = prevEnv;
      if (prevUrl !== undefined) process.env.UPSTASH_REDIS_REST_URL = prevUrl;
      if (prevToken !== undefined) process.env.UPSTASH_REDIS_REST_TOKEN = prevToken;
    }
  });
});
