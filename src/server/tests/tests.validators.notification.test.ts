/**
 * Rent_A_Basa - Unit Tests for Notification & Job Validators
 * File: src/server/tests/tests.validators.notification.test.ts
 *
 * Verifies validation rules for alerts, pagination filters, read receipts,
 * and background job enqueuing.
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  createNotificationSchema,
  queryNotificationsSchema,
  markNotificationReadSchema,
  enqueueJobSchema,
} from "../validators/validators.notification";

describe("Notification & Job Validators (validators.notification.ts)", () => {
  it("should validate a completely valid notification creation payload", () => {
    const validNotif = {
      userId: "123e4567-e89b-42d3-a456-426614174000",
      channel: "in_app" as const,
      type: "RENT_DUE",
      title: "Rent Due in 3 Days",
      message: "Monthly rent of BDT 25,000 is due on 2026-12-01.",
      payload: { amountBdt: 25000, dueDate: "2026-12-01" },
      dedupeKey: "rent_due:123e4567:2026-12-01",
    };

    const parsed = createNotificationSchema.parse(validNotif);
    assert.strictEqual(parsed.channel, "in_app");
    assert.strictEqual(parsed.type, "RENT_DUE");
    assert.strictEqual(parsed.dedupeKey, validNotif.dedupeKey);
  });

  it("should reject a notification with missing title or message", () => {
    const invalidEmpty = {
      userId: "123e4567-e89b-42d3-a456-426614174000",
      type: "RENT_DUE",
      title: "",
      message: "",
    };

    assert.throws(
      () => createNotificationSchema.parse(invalidEmpty),
      /title is required/
    );
  });

  it("should validate query notification parameters with coercion defaults", () => {
    const query = {
      limit: "15",
      offset: "30",
      status: "sent" as const,
    };

    const parsed = queryNotificationsSchema.parse(query);
    assert.strictEqual(parsed.limit, 15);
    assert.strictEqual(parsed.offset, 30);
    assert.strictEqual(parsed.status, "sent");
  });

  it("should validate mark notification read payload", () => {
    const payload = {
      notificationIds: [
        "123e4567-e89b-42d3-a456-426614174000",
        "223e4567-e89b-42d3-a456-426614174001",
      ],
    };

    const parsed = markNotificationReadSchema.parse(payload);
    assert.strictEqual(parsed.notificationIds.length, 2);

    assert.throws(
      () => markNotificationReadSchema.parse({ notificationIds: [] }),
      /At least one notification ID is required/
    );
  });

  it("should validate background job enqueuing payload", () => {
    const job = {
      type: "reminders.scan",
      payload: { scanDate: "2026-11-23" },
    };

    const parsed = enqueueJobSchema.parse(job);
    assert.strictEqual(parsed.type, "reminders.scan");
    assert.strictEqual(parsed.payload.scanDate, "2026-11-23");
  });
});
