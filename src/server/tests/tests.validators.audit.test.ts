/**
 * @file tests.validators.audit.test.ts
 * @description Unit tests for audit log schemas and request validation.
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  queryAuditLogsSchema,
  recordAuditLogSchema,
} from "../validators/validators.audit";

describe("Audit Log Validators (validators.audit.ts)", () => {
  it("queryAuditLogsSchema should validate empty query and apply defaults", () => {
    const parsed = queryAuditLogsSchema.parse({});
    assert.equal(parsed.limit, 50);
    assert.equal(parsed.offset, 0);
  });

  it("queryAuditLogsSchema should coerce string query parameters safely", () => {
    const parsed = queryAuditLogsSchema.parse({
      userId: "123e4567-e89b-42d3-a456-426614174000",
      entityType: "agreement",
      action: "AGREEMENT_LOCKED",
      limit: "25",
      offset: "10",
    });

    assert.equal(parsed.userId, "123e4567-e89b-42d3-a456-426614174000");
    assert.equal(parsed.entityType, "agreement");
    assert.equal(parsed.limit, 25);
    assert.equal(parsed.offset, 10);
  });

  it("recordAuditLogSchema should validate valid mutation entry", () => {
    const parsed = recordAuditLogSchema.parse({
      userId: "123e4567-e89b-42d3-a456-426614174001",
      action: "SETTLEMENT_SIGNED",
      entityType: "settlement",
      entityId: "123e4567-e89b-42d3-a456-426614174002",
      payload: { refundAmountBdt: 45000 },
      ipAddress: "127.0.0.1",
    });

    assert.equal(parsed.action, "SETTLEMENT_SIGNED");
    assert.equal(parsed.entityType, "settlement");
    assert.equal(parsed.payload?.refundAmountBdt, 45000);
  });

  it("recordAuditLogSchema should accept system actions without userId", () => {
    const parsed = recordAuditLogSchema.parse({
      action: "CRON_REMINDERS_SCAN",
      entityType: "system",
      entityId: null,
      payload: { processedCount: 15 },
    });

    assert.equal(parsed.action, "CRON_REMINDERS_SCAN");
    assert.equal(parsed.userId, undefined);
  });
});
