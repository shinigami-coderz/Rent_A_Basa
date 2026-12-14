/**
 * Rent_A_Basa - Rate Limiter Unit Tests
 * File: src/server/tests/tests.lib.rate-limiter.test.ts
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { checkRateLimit } from "../lib/lib.rate-limiter";
import { NextRequest } from "next/server";

describe("In-Memory Rate Limiter Utility (lib.rate-limiter.ts)", () => {
  it("should permit requests within rate limit threshold", () => {
    const prevTrust = process.env.TRUST_PROXY;
    process.env.TRUST_PROXY = "true";
    try {
      const req = new NextRequest("http://localhost:3000/api/v1/auth/login", {
        headers: { "x-forwarded-for": "192.168.1.100" },
      });

      for (let i = 0; i < 3; i++) {
        const result = checkRateLimit(req, {
          maxRequests: 3,
          windowSeconds: 60,
          keyPrefix: "test-auth",
        });
        assert.strictEqual(result, null, `Request ${i + 1} should be permitted`);
      }
    } finally {
      process.env.TRUST_PROXY = prevTrust;
    }
  });

  it("should block requests exceeding rate limit threshold with 429", () => {
    const prevTrust = process.env.TRUST_PROXY;
    process.env.TRUST_PROXY = "true";
    try {
      const req = new NextRequest("http://localhost:3000/api/v1/auth/login", {
        headers: { "x-forwarded-for": "192.168.1.100" },
      });

      const result = checkRateLimit(req, {
        maxRequests: 3,
        windowSeconds: 60,
        keyPrefix: "test-auth",
      });

      assert.notStrictEqual(result, null);
      assert.strictEqual(result?.status, 429);
      assert.ok(result?.headers.get("Retry-After"));
    } finally {
      process.env.TRUST_PROXY = prevTrust;
    }
  });

  it("should isolate limits per client IP address", () => {
    const prevTrust = process.env.TRUST_PROXY;
    process.env.TRUST_PROXY = "true";
    try {
      const reqAnotherIp = new NextRequest("http://localhost:3000/api/v1/auth/login", {
        headers: { "x-forwarded-for": "192.168.1.200" },
      });

      const result = checkRateLimit(reqAnotherIp, {
        maxRequests: 3,
        windowSeconds: 60,
        keyPrefix: "test-auth",
      });

      assert.strictEqual(result, null, "Different IP should not be blocked by other IP's limit");
    } finally {
      process.env.TRUST_PROXY = prevTrust;
    }
  });

  it("should enforce identifier-scoped limits regardless of spoofed IP headers", () => {
    const reqIp1 = new NextRequest("http://localhost:3000/api/v1/auth/login", {
      headers: { "x-forwarded-for": "10.0.0.1" },
    });
    const reqIp2 = new NextRequest("http://localhost:3000/api/v1/auth/login", {
      headers: { "x-forwarded-for": "10.0.0.2" },
    });

    for (let i = 0; i < 2; i++) {
      assert.strictEqual(
        checkRateLimit(reqIp1, {
          maxRequests: 2,
          windowSeconds: 60,
          keyPrefix: "test-account-scope",
          identifier: "victim@example.com",
        }),
        null
      );
    }

    const blockedFromOtherIp = checkRateLimit(reqIp2, {
      maxRequests: 2,
      windowSeconds: 60,
      keyPrefix: "test-account-scope",
      identifier: "victim@example.com",
    });
    assert.strictEqual(blockedFromOtherIp?.status, 429);
  });
});
