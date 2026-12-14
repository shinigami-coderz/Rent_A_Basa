/**
 * Rent_A_Basa - Security Hardening Regression Unit Tests
 * File: src/server/tests/tests.security.hardening.test.ts
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { trustedMediaUrl } from "../validators/validators.common";
import { apiInternalError } from "../lib/lib.response";
import { extractClientIp } from "../lib/lib.rate-limiter";
import { verifyCronBearerSecret } from "../lib/lib.auth";
import {
  ACCESS_TOKEN_COOKIE_NAME,
  REFRESH_TOKEN_COOKIE_NAME,
  setAuthCookies,
  clearAuthCookies,
} from "../lib/lib.cookies";
import { getRelayerWallet } from "../blockchain/client";
import { isValidUuid } from "../validators/validators.common";
import { isPlaceholderWalletAddress } from "../services/services.auth";
import { calculateRentForMonth } from "../lib/lib.rent-schedule";

describe("Security Hardening Controls", () => {
  describe("Trusted Media URL Validation", () => {
    const schema = trustedMediaUrl();

    it("accepts HTTPS ImageKit URLs", () => {
      assert.strictEqual(
        schema.safeParse("https://ik.imagekit.io/rentabasa/photo.jpg").success,
        true
      );
    });

    it("rejects javascript:, http:, loopback/IMDS, and arbitrary hosts", () => {
      assert.strictEqual(schema.safeParse("javascript:alert(1)").success, false);
      assert.strictEqual(
        schema.safeParse("http://ik.imagekit.io/rentabasa/photo.jpg").success,
        false
      );
      assert.strictEqual(
        schema.safeParse("https://169.254.169.254/latest/meta-data/").success,
        false
      );
      assert.strictEqual(
        schema.safeParse("https://evil.example.com/payload.png").success,
        false
      );
    });
  });

  describe("Client IP Extraction", () => {
    it("reads rightmost hop when proxy trust is enabled and ignores left-most spoofed entries", () => {
      const prevTrustProxy = process.env.TRUST_PROXY;
      try {
        process.env.TRUST_PROXY = "true";
        const req = new NextRequest("http://localhost:3000/api/v1/auth/login", {
          headers: { "x-forwarded-for": "1.2.3.4, 203.0.113.9" },
        });
        assert.strictEqual(extractClientIp(req), "203.0.113.9");
      } finally {
        process.env.TRUST_PROXY = prevTrustProxy;
      }
    });

    it("falls back to direct-client outside test/trusted-proxy when x-forwarded-for is supplied", () => {
      const mutableEnv = process.env as Record<string, string | undefined>;
      const prevNodeEnv = mutableEnv.NODE_ENV;
      const prevTrustProxy = mutableEnv.TRUST_PROXY;
      try {
        mutableEnv.NODE_ENV = "production";
        mutableEnv.TRUST_PROXY = "false";
        const req = new NextRequest("http://localhost:3000/api/v1/auth/login", {
          headers: { "x-forwarded-for": "1.2.3.4", "x-real-ip": "9.9.9.9" },
        });
        assert.strictEqual(extractClientIp(req), "direct-client");
      } finally {
        mutableEnv.NODE_ENV = prevNodeEnv;
        mutableEnv.TRUST_PROXY = prevTrustProxy;
      }
    });
  });

  describe("Internal Error Masking", () => {
    it("masks raw error details when NODE_ENV is production", async () => {
      const mutableEnv = process.env as Record<string, string | undefined>;
      const prevNodeEnv = mutableEnv.NODE_ENV;
      try {
        mutableEnv.NODE_ENV = "production";
        const res = apiInternalError(new Error("pg_hba.conf password authentication failed"), "Safe fallback");
        const body = await res.json();
        assert.strictEqual(res.status, 500);
        assert.strictEqual(body.message, "Safe fallback");
      } finally {
        mutableEnv.NODE_ENV = prevNodeEnv;
      }
    });
  });

  describe("Cron Bearer Verification", () => {
    it("rejects empty secret or JWT fallback and verifies constant-time CRON_SECRET", () => {
      const prevCron = process.env.CRON_SECRET;
      try {
        process.env.CRON_SECRET = "";
        const reqWithJwt = new NextRequest("http://localhost:3000/api/v1/jobs/run", {
          method: "POST",
          headers: { authorization: `Bearer ${process.env.JWT_ACCESS_SECRET || "dev_jwt_access_secret_key"}` },
        });
        assert.strictEqual(verifyCronBearerSecret(reqWithJwt), false);

        process.env.CRON_SECRET = "strong_cron_secret_at_least_16_chars";
        const validReq = new NextRequest("http://localhost:3000/api/v1/jobs/run", {
          method: "POST",
          headers: { authorization: "Bearer strong_cron_secret_at_least_16_chars" },
        });
        const wrongReq = new NextRequest("http://localhost:3000/api/v1/jobs/run", {
          method: "POST",
          headers: { authorization: "Bearer wrong_cron_secret_value_12345" },
        });
        assert.strictEqual(verifyCronBearerSecret(validReq), true);
        assert.strictEqual(verifyCronBearerSecret(wrongReq), false);
      } finally {
        process.env.CRON_SECRET = prevCron;
      }
    });
  });

  describe("Relayer Private Key Guard", () => {
    it("refuses Hardhat default mnemonic fallback in production when RELAYER_PRIVATE_KEY is unset", () => {
      const mutableEnv = process.env as Record<string, string | undefined>;
      const prevKey = mutableEnv.RELAYER_PRIVATE_KEY;
      const prevNodeEnv = mutableEnv.NODE_ENV;
      try {
        delete mutableEnv.RELAYER_PRIVATE_KEY;
        mutableEnv.NODE_ENV = "production";
        assert.throws(() => getRelayerWallet(), /RELAYER_PRIVATE_KEY/);
      } finally {
        mutableEnv.RELAYER_PRIVATE_KEY = prevKey;
        mutableEnv.NODE_ENV = prevNodeEnv;
      }
    });
  });

  describe("UUID Path Parameter & Wallet Placeholder Guards", () => {
    it("accepts valid UUIDs and rejects malformed non-UUID identifiers", () => {
      assert.strictEqual(isValidUuid("123e4567-e89b-42d3-a456-426614174000"), true);
      assert.strictEqual(isValidUuid("not-a-uuid"), false);
      assert.strictEqual(isValidUuid("1 OR 1=1"), false);
    });

    it("detects deterministic signup placeholder wallet addresses", () => {
      const email = "resident@example.com";
      const placeholder = `0x${crypto.createHash("sha256").update(email).digest("hex").slice(0, 40)}`;
      assert.strictEqual(isPlaceholderWalletAddress(email, placeholder), true);
      assert.strictEqual(
        isPlaceholderWalletAddress(email, "0xd81404795e8DF7b96E7AEF964eca576836236410"),
        false
      );
    });
  });

  describe("Deterministic Paisa Increment Calculation", () => {
    it("computes percentage and cap rent increments in integer Paisa without float drift", () => {
      const rent = calculateRentForMonth(19999.99, 12, {
        type: "percentage",
        percentage: 10,
        effectiveAfterMonths: 12,
      });
      assert.strictEqual(rent, 22000);
    });
  });

  describe("Authentication Cookie Attributes", () => {
    it("sets HttpOnly, SameSite=Strict, and Path=/ on access and refresh cookies", () => {
      const res = NextResponse.json({ ok: true });
      setAuthCookies(res, { accessToken: "access-jwt", refreshToken: "refresh-token" });

      const setCookieHeaders = res.headers.getSetCookie();
      assert.strictEqual(setCookieHeaders.length, 2);

      for (const name of [ACCESS_TOKEN_COOKIE_NAME, REFRESH_TOKEN_COOKIE_NAME]) {
        const header = setCookieHeaders.find((item) => item.startsWith(`${name}=`));
        assert.ok(header, `Expected Set-Cookie header for ${name}`);
        assert.match(header, /HttpOnly/i);
        assert.match(header, /SameSite=Strict/i);
        assert.match(header, /Path=\//i);
      }
    });

    it("clears both auth cookies with empty values, Max-Age=0, and epoch Expires", () => {
      const res = NextResponse.json({ ok: true });
      clearAuthCookies(res);

      const setCookieHeaders = res.headers.getSetCookie();
      assert.strictEqual(setCookieHeaders.length, 2);

      for (const name of [ACCESS_TOKEN_COOKIE_NAME, REFRESH_TOKEN_COOKIE_NAME]) {
        const header = setCookieHeaders.find((item) => item.startsWith(`${name}=;`));
        assert.ok(header, `Expected cleared Set-Cookie header for ${name}`);
        assert.match(header, /Max-Age=0/i);
        assert.match(header, /Expires=Thu, 01 Jan 1970 00:00:00 GMT/i);
        assert.match(header, /SameSite=Strict/i);
        assert.match(header, /HttpOnly/i);
      }
    });
  });
});
