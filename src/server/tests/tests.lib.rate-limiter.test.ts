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
  });

  it("should block requests exceeding rate limit threshold with 429", () => {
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
  });

  it("should isolate limits per client IP address", () => {
    const reqAnotherIp = new NextRequest("http://localhost:3000/api/v1/auth/login", {
      headers: { "x-forwarded-for": "192.168.1.200" },
    });

    const result = checkRateLimit(reqAnotherIp, {
      maxRequests: 3,
      windowSeconds: 60,
      keyPrefix: "test-auth",
    });

    assert.strictEqual(result, null, "Different IP should not be blocked by other IP's limit");
  });
});
