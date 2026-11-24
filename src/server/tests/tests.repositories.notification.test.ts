/**
 * @file tests.repositories.notification.test.ts
 * @description Unit tests for notification and background job database repositories.
 * Tests parameter handling, SQL construction, pagination, and retry logic with mocked DB queries.
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import * as notificationRepo from "../db/repositories/repositories.notification";
import * as jobRepo from "../db/repositories/repositories.job";
import * as dbClient from "../db/db.client";

describe("Notification and Job Repositories Unit Tests", () => {
  it("createNotification should format parameters and insert notification row", async () => {
    let capturedSql = "";
    let capturedParams: any[] = [];

    const originalQuery = dbClient.query;
    (dbClient as any).query = async (sql: string, params: any[]) => {
      capturedSql = sql;
      capturedParams = params;
      return {
        rows: [
          {
            id: "123e4567-e89b-42d3-a456-426614174000",
            user_id: params[0],
            channel: params[1],
            type: params[2],
            title: params[3],
            message: params[4],
            payload: JSON.parse(params[5]),
            dedupe_key: params[6],
            status: "queued",
            attempts: 0,
            last_error: null,
            sent_at: null,
            read_at: null,
            created_at: new Date(),
            updated_at: new Date(),
          },
        ],
        rowCount: 1,
      };
    };

    try {
      const created = await notificationRepo.createNotification({
        userId: "123e4567-e89b-42d3-a456-426614174001",
        channel: "in_app",
        type: "RENT_DUE",
        title: "Rent Due Tomorrow",
        message: "Your rent installment of 25,000 BDT is due on 2026-12-01.",
        payload: { agreement_id: "123e4567-e89b-42d3-a456-426614174002" },
      });

      assert.ok(capturedSql.includes("INSERT INTO notifications"));
      assert.equal(capturedParams[0], "123e4567-e89b-42d3-a456-426614174001");
      assert.equal(capturedParams[1], "in_app");
      assert.equal(capturedParams[2], "RENT_DUE");
      assert.equal(capturedParams[3], "Rent Due Tomorrow");
      assert.equal(created.id, "123e4567-e89b-42d3-a456-426614174000");
    } finally {
      (dbClient as any).query = originalQuery;
    }
  });

  it("findNotificationsForUser should handle unread count and paginated items", async () => {
    const originalQuery = dbClient.query;
    (dbClient as any).query = async (sql: string, params: any[]) => {
      if (sql.includes("COUNT(*)::int AS unread_count")) {
        return { rows: [{ unread_count: 3 }], rowCount: 1 };
      }
      if (sql.includes("COUNT(*)::int AS total")) {
        return { rows: [{ total: 10 }], rowCount: 1 };
      }
      return {
        rows: [
          {
            id: "123e4567-e89b-42d3-a456-426614174010",
            user_id: params[0],
            channel: "in_app",
            type: "RENT_DUE",
            title: "Test Alert",
            message: "Body content",
            payload: {},
            dedupe_key: null,
            status: "sent",
            attempts: 1,
            last_error: null,
            sent_at: new Date(),
            read_at: null,
            created_at: new Date(),
            updated_at: new Date(),
          },
        ],
        rowCount: 1,
      };
    };

    try {
      const summary = await notificationRepo.findNotificationsForUser(
        "123e4567-e89b-42d3-a456-426614174001",
        { unreadOnly: true, limit: 10, offset: 0 }
      );

      assert.equal(summary.unread_count, 3);
      assert.equal(summary.total, 10);
      assert.equal(summary.items.length, 1);
      assert.equal(summary.items[0].id, "123e4567-e89b-42d3-a456-426614174010");
    } finally {
      (dbClient as any).query = originalQuery;
    }
  });

  it("markNotificationsAsRead should update all unread or specific ids", async () => {
    let capturedSql = "";
    let capturedParams: any[] = [];

    const originalQuery = dbClient.query;
    (dbClient as any).query = async (sql: string, params: any[]) => {
      capturedSql = sql;
      capturedParams = params;
      return { rows: [], rowCount: 2 };
    };

    try {
      const updatedCount = await notificationRepo.markNotificationsAsRead(
        "123e4567-e89b-42d3-a456-426614174001",
        ["123e4567-e89b-42d3-a456-426614174010", "123e4567-e89b-42d3-a456-426614174011"]
      );

      assert.ok(capturedSql.includes("UPDATE notifications"));
      assert.ok(capturedSql.includes("AND id = ANY($2::uuid[])"));
      assert.equal(updatedCount, 2);
      assert.equal(capturedParams[0], "123e4567-e89b-42d3-a456-426614174001");
    } finally {
      (dbClient as any).query = originalQuery;
    }
  });

  it("createReminder should insert reminder with ON CONFLICT DO NOTHING", async () => {
    let capturedSql = "";

    const originalQuery = dbClient.query;
    (dbClient as any).query = async (sql: string, params: any[]) => {
      capturedSql = sql;
      return {
        rows: [
          {
            id: "123e4567-e89b-42d3-a456-426614174020",
            agreement_id: params[0],
            kind: params[1],
            target_user_id: params[2],
            target_date: params[3],
            send_at: new Date(params[4]),
            status: "scheduled",
            dedupe_key: params[5],
            created_at: new Date(),
            updated_at: new Date(),
          },
        ],
        rowCount: 1,
      };
    };

    try {
      const reminder = await notificationRepo.createReminder({
        agreementId: "123e4567-e89b-42d3-a456-426614174002",
        kind: "rent_due",
        targetUserId: "123e4567-e89b-42d3-a456-426614174001",
        targetDate: "2026-11-28",
        sendAt: new Date(),
        dedupeKey: "rem:123e4567-e89b-42d3-a456-426614174003:rent_due",
      });

      assert.ok(capturedSql.includes("ON CONFLICT (dedupe_key) DO NOTHING"));
      assert.ok(reminder);
      assert.equal(reminder?.kind, "rent_due");
    } finally {
      (dbClient as any).query = originalQuery;
    }
  });

  it("enqueueJob should insert pending background task into jobs table", async () => {
    let capturedSql = "";
    let capturedParams: any[] = [];

    const originalQuery = dbClient.query;
    (dbClient as any).query = async (sql: string, params: any[]) => {
      capturedSql = sql;
      capturedParams = params;
      return {
        rows: [
          {
            id: "123e4567-e89b-42d3-a456-426614174030",
            type: params[0],
            payload: JSON.parse(params[1]),
            status: "pending",
            attempts: 0,
            max_attempts: params[2],
            run_at: new Date(params[3]),
            locked_at: null,
            locked_by: null,
            last_error: null,
            created_at: new Date(),
            updated_at: new Date(),
          },
        ],
        rowCount: 1,
      };
    };

    try {
      const job = await jobRepo.enqueueJob({
        type: "notifications.dispatch",
        payload: { notificationId: "123e4567-e89b-42d3-a456-426614174000" },
      });

      assert.ok(capturedSql.includes("INSERT INTO jobs"));
      assert.equal(capturedParams[0], "notifications.dispatch");
      assert.equal(job.status, "pending");
      assert.equal(job.max_attempts, 3);
    } finally {
      (dbClient as any).query = originalQuery;
    }
  });

  it("failJob should schedule retry with exponential backoff if attempts < max_attempts", async () => {
    const originalQuery = dbClient.query;
    (dbClient as any).query = async (sql: string, params: any[]) => {
      if (sql.includes("SELECT attempts, max_attempts")) {
        return { rows: [{ attempts: 2, max_attempts: 5 }], rowCount: 1 };
      }
      return {
        rows: [
          {
            id: params[0],
            type: "notifications.dispatch",
            payload: {},
            status: "pending",
            attempts: 2,
            max_attempts: 5,
            run_at: new Date(),
            locked_at: null,
            locked_by: null,
            last_error: params[1],
            created_at: new Date(),
            updated_at: new Date(),
          },
        ],
        rowCount: 1,
      };
    };

    try {
      const retried = await jobRepo.failJob(
        "123e4567-e89b-42d3-a456-426614174030",
        new Error("SMTP connection timeout")
      );

      assert.ok(retried);
      assert.equal(retried?.status, "pending");
      assert.equal(retried?.last_error, "SMTP connection timeout");
    } finally {
      (dbClient as any).query = originalQuery;
    }
  });
});
