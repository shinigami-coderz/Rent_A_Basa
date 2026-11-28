/**
 * Rent_A_Basa - Unit Tests for Forgot/Reset Password & Daily Unverified Account Cleanup
 * File: src/server/tests/tests.services.auth.test.ts
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import crypto from "crypto";
import * as authService from "../services/services.auth";
import * as jobService from "../services/services.job";
import * as scheduler from "../lib/lib.scheduler";
import * as userRepo from "../db/repositories/repositories.user";
import * as jobRepo from "../db/repositories/repositories.job";
import * as dbClient from "../db/db.client";
import * as passwordLib from "../lib/lib.password";
import * as emailLib from "../lib/lib.email";

describe("Forgot Password, Reset Password & Unverified Account Cleanup", () => {
  it("requestPasswordReset should return generic success even when user does not exist (anti-enumeration)", async () => {
    const originalFind = userRepo.findUserByEmail;
    (userRepo as any).findUserByEmail = async () => null;

    try {
      const res = await authService.requestPasswordReset("nonexistent@example.com");
      assert.strictEqual(res.success, true);
      assert.match(res.message, /If an account exists/);
    } finally {
      (userRepo as any).findUserByEmail = originalFind;
    }
  });

  it("requestPasswordReset should store hashed token pair, dispatch email, and log audit entry", async () => {
    const originalFind = userRepo.findUserByEmail;
    const originalSetReset = userRepo.setPasswordResetToken;
    const originalAudit = userRepo.recordAuditLog;
    const originalSendResetEmail = emailLib.sendPasswordResetEmail;

    let storedTokenHash = "";
    let loggedAction = "";
    let dispatchedCode = "";
    let dispatchedToken = "";

    (userRepo as any).findUserByEmail = async () => ({
      id: "user-uuid-1",
      name: "Rafiq Hasan",
      email: "rafiq@example.com",
    });
    (userRepo as any).setPasswordResetToken = async (_id: string, tokenHash: string) => {
      storedTokenHash = tokenHash;
    };
    (userRepo as any).recordAuditLog = async (entry: any) => {
      loggedAction = entry.action;
    };
    (emailLib as any).sendPasswordResetEmail = async (
      _to: string,
      _name: string,
      code: string,
      token: string
    ) => {
      dispatchedCode = code;
      dispatchedToken = token;
      return { success: true };
    };

    try {
      const res = await authService.requestPasswordReset("rafiq@example.com");
      assert.strictEqual(res.success, true);
      assert.strictEqual(loggedAction, "PASSWORD_RESET_REQUESTED");
      assert.match(dispatchedCode, /^\d{6}$/);
      assert.match(dispatchedToken, /^[a-f0-9]{64}$/);
      // Stored format must be `${sha256(code)}:${sha256(linkToken)}` = 64 + 1 + 64 chars
      assert.match(storedTokenHash, /^[a-f0-9]{64}:[a-f0-9]{64}$/);
    } finally {
      (userRepo as any).findUserByEmail = originalFind;
      (userRepo as any).setPasswordResetToken = originalSetReset;
      (userRepo as any).recordAuditLog = originalAudit;
      (emailLib as any).sendPasswordResetEmail = originalSendResetEmail;
    }
  });

  it("resetPassword should reject invalid or expired tokens", async () => {
    const originalFindByReset = userRepo.findUserByPasswordResetToken;
    (userRepo as any).findUserByPasswordResetToken = async () => null;

    try {
      await assert.rejects(
        () => authService.resetPassword("000000", "NewStrongPass123"),
        /Invalid or expired password reset/
      );
    } finally {
      (userRepo as any).findUserByPasswordResetToken = originalFindByReset;
    }
  });

  it("resetPassword should update password hash, clear token, and revoke all user sessions", async () => {
    const originalFindByReset = userRepo.findUserByPasswordResetToken;
    const originalHashPw = passwordLib.hashPassword;
    const originalUpdatePw = userRepo.updatePasswordAndClearResetToken;
    const originalDeleteSessions = userRepo.deleteAllUserSessions;
    const originalAudit = userRepo.recordAuditLog;

    const sampleCode = "654321";
    const expectedHash = crypto.createHash("sha256").update(sampleCode).digest("hex");

    let queriedHash = "";
    let clearedAndUpdated = false;
    let sessionsRevokedFor = "";
    let auditAction = "";

    (userRepo as any).findUserByPasswordResetToken = async (hash: string) => {
      queriedHash = hash;
      return { id: "user-uuid-1", email: "rafiq@example.com" };
    };
    (passwordLib as any).hashPassword = async () => "$2b$12$mockhashedpassword";
    (userRepo as any).updatePasswordAndClearResetToken = async (id: string, hash: string) => {
      assert.strictEqual(id, "user-uuid-1");
      assert.strictEqual(hash, "$2b$12$mockhashedpassword");
      clearedAndUpdated = true;
      return { id };
    };
    (userRepo as any).deleteAllUserSessions = async (id: string) => {
      sessionsRevokedFor = id;
    };
    (userRepo as any).recordAuditLog = async (entry: any) => {
      auditAction = entry.action;
    };

    try {
      const res = await authService.resetPassword(sampleCode, "NewStrongPass123", "rafiq@example.com");
      assert.strictEqual(res.success, true);
      assert.strictEqual(queriedHash, expectedHash);
      assert.strictEqual(clearedAndUpdated, true);
      assert.strictEqual(sessionsRevokedFor, "user-uuid-1");
      assert.strictEqual(auditAction, "PASSWORD_RESET_COMPLETED");
    } finally {
      (userRepo as any).findUserByPasswordResetToken = originalFindByReset;
      (passwordLib as any).hashPassword = originalHashPw;
      (userRepo as any).updatePasswordAndClearResetToken = originalUpdatePw;
      (userRepo as any).deleteAllUserSessions = originalDeleteSessions;
      (userRepo as any).recordAuditLog = originalAudit;
    }
  });

  it("purgeUnverifiedAccounts should delete expired unverified users and record non-PII audit log", async () => {
    const originalDeleteExpired = userRepo.deleteExpiredUnverifiedUsers;
    const originalAudit = userRepo.recordAuditLog;

    let capturedRetention = 0;
    let auditEntry: any = null;

    (userRepo as any).deleteExpiredUnverifiedUsers = async (hours: number) => {
      capturedRetention = hours;
      return { deletedCount: 3, deletedIds: ["u1", "u2", "u3"] };
    };
    (userRepo as any).recordAuditLog = async (entry: any) => {
      auditEntry = entry;
    };

    try {
      const res = await authService.purgeUnverifiedAccounts(24);
      assert.strictEqual(capturedRetention, 24);
      assert.strictEqual(res.deletedCount, 3);
      assert.strictEqual(auditEntry.action, "UNVERIFIED_ACCOUNTS_PURGED");
      assert.strictEqual(auditEntry.payload.deletedCount, 3);
    } finally {
      (userRepo as any).deleteExpiredUnverifiedUsers = originalDeleteExpired;
      (userRepo as any).recordAuditLog = originalAudit;
    }
  });

  it("executeJob should handle 'users.cleanup_unverified' job type", async () => {
    const originalDeleteExpired = userRepo.deleteExpiredUnverifiedUsers;
    const originalAudit = userRepo.recordAuditLog;

    let calledWithHours: number | undefined;
    (userRepo as any).deleteExpiredUnverifiedUsers = async (hours: number) => {
      calledWithHours = hours;
      return { deletedCount: 1, deletedIds: ["u9"] };
    };
    (userRepo as any).recordAuditLog = async () => {};

    try {
      await jobService.executeJob({
        id: "job-cleanup-1",
        type: "users.cleanup_unverified",
        payload: { retentionHours: 24 },
        run_at: new Date(),
        status: "processing",
        attempts: 1,
        max_attempts: 3,
        last_error: null,
        locked_by: "worker",
        locked_at: new Date(),
        created_at: new Date(),
        updated_at: new Date(),
      });
      assert.strictEqual(calledWithHours, 24);
    } finally {
      (userRepo as any).deleteExpiredUnverifiedUsers = originalDeleteExpired;
      (userRepo as any).recordAuditLog = originalAudit;
    }
  });

  it("runDailyUnverifiedCleanupIfDue should skip when already executed within last 24h", async () => {
    const originalQuery = dbClient.query;
    const originalEnqueue = jobRepo.enqueueJob;
    let enqueued = false;

    (dbClient as any).query = async () => ({ rows: [{ id: "existing-job-1" }], rowCount: 1 });
    (jobRepo as any).enqueueJob = async () => {
      enqueued = true;
      return {} as any;
    };

    try {
      const res = await scheduler.runDailyUnverifiedCleanupIfDue();
      assert.strictEqual(res.ran, false);
      assert.strictEqual(res.reason, "already_executed_within_24h");
      assert.strictEqual(enqueued, false);
    } finally {
      (dbClient as any).query = originalQuery;
      (jobRepo as any).enqueueJob = originalEnqueue;
    }
  });
});
