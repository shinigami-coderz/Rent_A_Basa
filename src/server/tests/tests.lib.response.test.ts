/**
 * @file tests.lib.response.test.ts
 * @description Unit tests for standardized API response helpers (lib.response.ts).
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { z } from "zod";
import {
  formatZodError,
  apiValidationError,
  apiUnauthorized,
  apiForbidden,
  apiNotFound,
  apiBadRequest,
  apiInternalError,
} from "../lib/lib.response";

describe("API Response Utilities (lib.response.ts)", () => {
  it("formatZodError should extract field names and exact validation messages", () => {
    const testSchema = z.object({
      email: z.string().email("Invalid email address"),
      amount: z.number().positive("Amount must be positive"),
    });

    const result = testSchema.safeParse({ email: "invalid", amount: -10 });
    assert.equal(result.success, false);
    if (!result.success) {
      const formatted = formatZodError(result.error);
      assert.ok(formatted.includes("email: Invalid email address"));
      assert.ok(formatted.includes("amount: Amount must be positive"));
    }
  });

  it("apiValidationError should return 400 with descriptive message and field details", async () => {
    const testSchema = z.object({
      phone: z.string().min(11, "Phone number is too short"),
    });
    const result = testSchema.safeParse({ phone: "123" });
    assert.equal(result.success, false);
    if (!result.success) {
      const response = apiValidationError(result.error);
      assert.equal(response.status, 400);
      const data = await response.json();
      assert.equal(data.success, false);
      assert.ok(data.message.includes("Validation failed: phone: Phone number is too short"));
      assert.equal(data.code, "VALIDATION_ERROR");
      assert.ok(data.details.phone);
    }
  });

  it("apiUnauthorized should return 401 with descriptive message", async () => {
    const response = apiUnauthorized("Missing Bearer token");
    assert.equal(response.status, 401);
    const data = await response.json();
    assert.equal(data.success, false);
    assert.equal(data.message, "Missing Bearer token");
    assert.equal(data.error, "Missing Bearer token");
    assert.equal(data.code, "UNAUTHORIZED");
  });

  it("apiForbidden should return 403 with descriptive message", async () => {
    const response = apiForbidden("Admin privileges required");
    assert.equal(response.status, 403);
    const data = await response.json();
    assert.equal(data.success, false);
    assert.equal(data.message, "Admin privileges required");
    assert.equal(data.code, "FORBIDDEN");
  });

  it("apiNotFound should return 404 with descriptive message", async () => {
    const response = apiNotFound("Listing not found with ID 123");
    assert.equal(response.status, 404);
    const data = await response.json();
    assert.equal(data.success, false);
    assert.equal(data.message, "Listing not found with ID 123");
    assert.equal(data.code, "NOT_FOUND");
  });

  it("apiInternalError should extract message from Error object or string", async () => {
    const response = apiInternalError(new Error("Database connection timed out"));
    assert.equal(response.status, 500);
    const data = await response.json();
    assert.equal(data.success, false);
    assert.equal(data.message, "Database connection timed out");
    assert.equal(data.code, "INTERNAL_SERVER_ERROR");
  });
});
