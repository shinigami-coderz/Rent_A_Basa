/**
 * @file tests.services.notification.test.ts
 * @description Unit tests for notification, reminder, and background job queue domain services.
 * Tests dispatching, milestone scanning, unread tracking, and worker job processing.
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import * as notificationService from "../services/services.notification";
import * as reminderService from "../services/services.reminder";
import * as jobService from "../services/services.job";
import * as notificationRepo from "../db/repositories/repositories.notification";
import * as jobRepo from "../db/repositories/repositories.job";
import * as dbClient from "../db/db.client";

describe("Notification, Reminder & Job Domain Services Unit Tests", () => {
  it("sendNotification should queue in_app notifications and return created item", async () => {
    const originalCreate = notificationRepo.createNotification;
    (notificationRepo as any).createNotification = async (input: any) => ({
      id: "123e4567-e89b-42d3-a456-426614174050",
      user_id: input.userId,
      channel: input.channel || "in_app",
      type: input.type,
      title: input.title,
      message: input.message,
      payload: input.payload || {},
      dedupe_key: input.dedupeKey || null,
      status: "queued",
      attempts: 0,
      last_error: null,
      sent_at: null,
      read_at: null,
      created_at: new Date(),
      updated_at: new Date(),
    });

    try {
      const result = await notificationService.sendNotification({
        userId: "123e4567-e89b-42d3-a456-426614174001",
        channel: "in_app",
        type: "RENT_DUE",
        title: "Rent Due",
        message: "Your monthly rent is due tomorrow.",
      });

      assert.equal(result.id, "123e4567-e89b-42d3-a456-426614174050");
      assert.equal(result.status, "queued");
      assert.equal(result.channel, "in_app");
    } finally {
      (notificationRepo as any).createNotification = originalCreate;
    }
  });

  it("sendNotification with email channel should enqueue background job", async () => {
    let jobEnqueued = false;
    const originalCreate = notificationRepo.createNotification;
    const originalEnqueue = jobRepo.enqueueJob;

    (notificationRepo as any).createNotification = async (input: any) => ({
      id: "123e4567-e89b-42d3-a456-426614174051",
      user_id: input.userId,
      channel: "email",
      type: input.type,
      title: input.title,
      message: input.message,
      payload: {},
      dedupe_key: null,
      status: "queued",
      attempts: 0,
      last_error: null,
      sent_at: null,
      read_at: null,
      created_at: new Date(),
      updated_at: new Date(),
    });

    (jobRepo as any).enqueueJob = async (input: any) => {
      jobEnqueued = true;
      return {
        id: "123e4567-e89b-42d3-a456-426614174052",
        type: input.type,
        payload: input.payload,
        status: "pending",
        attempts: 0,
        max_attempts: 3,
        run_at: new Date(),
        locked_by: null,
        locked_at: null,
        last_error: null,
        created_at: new Date(),
        updated_at: new Date(),
      };
    };

    try {
      const result = await notificationService.sendNotification({
        userId: "123e4567-e89b-42d3-a456-426614174001",
        channel: "email",
        type: "AGREEMENT_LOCKED",
        title: "Agreement Finalized",
        message: "Your tenancy agreement has been digitally signed and locked.",
      });

      assert.equal(result.channel, "email");
      assert.ok(jobEnqueued);
    } finally {
      (notificationRepo as any).createNotification = originalCreate;
      (jobRepo as any).enqueueJob = originalEnqueue;
    }
  });

  it("markNotificationsRead and markAllNotificationsRead should update read status", async () => {
    const originalMark = notificationRepo.markNotificationsAsRead;
    (notificationRepo as any).markNotificationsAsRead = async (
      userId: string,
      ids?: string[]
    ) => (ids ? ids.length : 5);

    try {
      const batchResult = await notificationService.markNotificationsRead(
        "123e4567-e89b-42d3-a456-426614174001",
        ["123e4567-e89b-42d3-a456-426614174050", "123e4567-e89b-42d3-a456-426614174051"]
      );
      assert.equal(batchResult.updatedCount, 2);

      const allResult = await notificationService.markAllNotificationsRead(
        "123e4567-e89b-42d3-a456-426614174001"
      );
      assert.equal(allResult.updatedCount, 5);
    } finally {
      (notificationRepo as any).markNotificationsAsRead = originalMark;
    }
  });

  it("scanRentReminders should detect due payments and schedule deduplicated reminders", async () => {
    const originalQuery = dbClient.query;
    const originalCreateReminder = notificationRepo.createReminder;

    (dbClient as any).query = async () => ({
      rows: [
        {
          payment_id: "123e4567-e89b-42d3-a456-426614174060",
          agreement_id: "123e4567-e89b-42d3-a456-426614174061",
          due_date: "2026-12-01",
          amount: "25000.00",
          status: "pending",
          tenant_id: "123e4567-e89b-42d3-a456-426614174001",
          landlord_id: "123e4567-e89b-42d3-a456-426614174002",
        },
      ],
      rowCount: 1,
    });

    (notificationRepo as any).createReminder = async (input: any) => ({
      id: "123e4567-e89b-42d3-a456-426614174070",
      agreement_id: input.agreementId,
      kind: input.kind,
      target_user_id: input.targetUserId,
      target_date: input.targetDate,
      send_at: input.sendAt,
      status: "scheduled",
      dedupe_key: input.dedupeKey,
      created_at: new Date(),
      updated_at: new Date(),
    });

    try {
      // Mock target date 3 days before payment due date (2026-11-28)
      const targetDate = new Date("2026-11-28T00:00:00Z");
      const scanResult = await reminderService.scanRentReminders(targetDate);

      assert.equal(scanResult.scheduledCount, 1);
      assert.equal(scanResult.reminders[0].kind, "rent_due");
      assert.equal(
        scanResult.reminders[0].dedupe_key,
        "rem:rent_due_3d:123e4567-e89b-42d3-a456-426614174060"
      );
    } finally {
      (dbClient as any).query = originalQuery;
      (notificationRepo as any).createReminder = originalCreateReminder;
    }
  });

  it("processJobQueue should claim, execute and complete pending tasks", async () => {
    let claimed = false;
    let completed = false;

    const originalClaim = jobRepo.claimNextJob;
    const originalComplete = jobRepo.completeJob;
    const originalQuery = dbClient.query;

    (jobRepo as any).claimNextJob = async () => {
      if (claimed) return null; // Only one job in this test
      claimed = true;
      return {
        id: "123e4567-e89b-42d3-a456-426614174080",
        type: "payments.status_check",
        payload: {},
        status: "processing",
        attempts: 1,
        max_attempts: 3,
        run_at: new Date(),
        locked_by: "test-worker",
        locked_at: new Date(),
        last_error: null,
        created_at: new Date(),
        updated_at: new Date(),
      };
    };

    (jobRepo as any).completeJob = async (id: string) => {
      completed = true;
      return null;
    };

    (dbClient as any).query = async () => ({ rows: [], rowCount: 0 });

    try {
      const summary = await jobService.processJobQueue("test-worker", 5);

      assert.equal(summary.processed, 1);
      assert.equal(summary.completed, 1);
      assert.equal(summary.failed, 0);
      assert.ok(completed);
    } finally {
      (jobRepo as any).claimNextJob = originalClaim;
      (jobRepo as any).completeJob = originalComplete;
      (dbClient as any).query = originalQuery;
    }
  });
});
