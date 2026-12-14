/**
 * @file tests.repositories.audit.test.ts
 * @description Unit tests for audit log database repository and system analytics.
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import * as auditRepo from "../db/repositories/repositories.audit";
import * as dbClient from "../db/db.client";

describe("Audit Log & Analytics Repository (repositories.audit.ts)", () => {
  it("recordAuditLog should format SQL insert and return created row", async () => {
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
            action: params[1],
            entity_type: params[2],
            entity_id: params[3],
            payload: params[4] ? JSON.parse(params[4]) : null,
            ip_address: params[5],
            created_at: new Date(),
          },
        ],
        rowCount: 1,
      };
    };

    try {
      const created = await auditRepo.recordAuditLog({
        userId: "123e4567-e89b-42d3-a456-426614174001",
        action: "AGREEMENT_LOCKED",
        entityType: "agreement",
        entityId: "123e4567-e89b-42d3-a456-426614174002",
        payload: { monthlyRentBdt: 25000 },
        ipAddress: "192.168.1.1",
      });

      assert.ok(capturedSql.includes("INSERT INTO audit_logs"));
      assert.equal(capturedParams[0], "123e4567-e89b-42d3-a456-426614174001");
      assert.equal(capturedParams[1], "AGREEMENT_LOCKED");
      assert.equal(capturedParams[2], "agreement");
      assert.equal(created.id, "123e4567-e89b-42d3-a456-426614174000");
    } finally {
      (dbClient as any).query = originalQuery;
    }
  });

  it("findAuditLogs should construct filtered query with user details", async () => {
    let capturedSql = "";

    const originalQuery = dbClient.query;
    (dbClient as any).query = async (sql: string, params: any[]) => {
      capturedSql = sql;
      if (sql.includes("COUNT(*)::int AS total")) {
        return { rows: [{ total: 1 }], rowCount: 1 };
      }
      return {
        rows: [
          {
            id: "123e4567-e89b-42d3-a456-426614174000",
            user_id: "123e4567-e89b-42d3-a456-426614174001",
            action: "AUTH_LOGIN",
            entity_type: "user",
            entity_id: "123e4567-e89b-42d3-a456-426614174001",
            payload: {},
            ip_address: "127.0.0.1",
            created_at: new Date(),
            user_name: "Admin User",
            user_email: "admin@rentabasa.com",
            user_role: "admin",
          },
        ],
        rowCount: 1,
      };
    };

    try {
      const result = await auditRepo.findAuditLogs({
        action: "AUTH_LOGIN",
        limit: 10,
        offset: 0,
      });

      assert.equal(result.total, 1);
      assert.equal(result.items.length, 1);
      assert.equal(result.items[0].user_name, "Admin User");
    } finally {
      (dbClient as any).query = originalQuery;
    }
  });

  it("getSystemAnalytics should aggregate metrics from all domain tables", async () => {
    const originalQuery = dbClient.query;
    (dbClient as any).query = async (sql: string) => {
      if (sql.includes("FROM users")) {
        return { rows: [{ total: 50, tenants: 30, landlords: 18, admins: 2, verified_count: 45 }] };
      }
      if (sql.includes("FROM listings")) {
        return { rows: [{ total: 20, active: 15, rented: 5 }] };
      }
      if (sql.includes("FROM agreements")) {
        return { rows: [{ total: 10, draft: 2, locked: 6, completed: 2 }] };
      }
      if (sql.includes("FROM payments")) {
        return { rows: [{ total_recorded_count: 40, confirmed_count: 38, disputed_count: 2, total_recorded_bdt: 1000000 }] };
      }
      if (sql.includes("FROM settlements")) {
        return { rows: [{ total_proposals: 5, settled_count: 4 }] };
      }
      if (sql.includes("FROM reviews")) {
        return { rows: [{ total_count: 8, avg_rating: 4.8 }] };
      }
      if (sql.includes("FROM jobs")) {
        return { rows: [{ pending_jobs: 1, failed_jobs: 0 }] };
      }
      return { rows: [] };
    };

    try {
      const stats = await auditRepo.getSystemAnalytics();

      assert.equal(stats.users.total, 50);
      assert.equal(stats.users.tenants, 30);
      assert.equal(stats.listings.active, 15);
      assert.equal(stats.agreements.locked, 6);
      assert.equal(stats.payments.totalRecordedBdt, 1000000);
      assert.equal(stats.reviews.averagePlatformScore, 4.8);
      assert.equal(stats.systemHealth.databaseConnected, true);
    } finally {
      (dbClient as any).query = originalQuery;
    }
  });
});
