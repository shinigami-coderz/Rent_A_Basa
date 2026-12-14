/**
 * @file services.job.ts
 * @description Background job runner and queue processor service for Rent_A_Basa.
 * Processes async tasks with worker locks, bounds retry counts, and manages recurring cron scans.
 *
 * Complies with:
 *   - Hard Rule 1 (No money movement: jobs handle alerts and record consistency)
 *   - PostgreSQL FOR UPDATE SKIP LOCKED atomic concurrency
 *
 * Follows naming convention: foldername.filename.extension
 */

import * as jobRepo from "../db/repositories/repositories.job";
import * as reminderService from "./services.reminder";
import * as notificationService from "./services.notification";
import * as authService from "./services.auth";
import { DbJob, JobType } from "../types/types.notification";

/**
 * Worker processor that executes a single claimed job according to its type.
 *
 * @param job - The locked DbJob to execute.
 */
export async function executeJob(job: DbJob): Promise<void> {
  const { type, payload } = job;

  switch (type as JobType) {
    case "reminders.scan": {
      // 1. Scan rent reminders
      await reminderService.scanRentReminders();
      // 2. Scan agreement signature reminders
      await reminderService.scanAgreementSignatureReminders();
      // 3. Process due reminders and send notifications
      await reminderService.processDueReminders();
      break;
    }

    case "notifications.dispatch": {
      const notificationId = payload?.notificationId;
      if (!notificationId) {
        throw new Error("Missing notificationId in job payload");
      }
      await notificationService.dispatchNotification(notificationId);
      break;
    }

    case "payments.status_check": {
      // Periodic check to mark overdue payments in the database
      // payments with status 'upcoming' and due_date < TODAY
      const sql = `
        UPDATE payments
        SET status = 'overdue', updated_at = NOW()
        WHERE status = 'upcoming' AND due_date < CURRENT_DATE;
      `;
      const { query } = await import("../db/db.client");
      await query(sql);
      break;
    }

    case "users.cleanup_unverified": {
      const retentionHours =
        typeof payload?.retentionHours === "number" ? payload.retentionHours : undefined;
      await authService.purgeUnverifiedAccounts(retentionHours);
      break;
    }

    default:
      throw new Error(`Unknown job type: ${type}`);
  }
}

/**
 * Polls and runs next batch of pending background tasks.
 *
 * @param workerId - Identifier of the executing worker process.
 * @param batchSize - Maximum number of jobs to process in this run.
 * @returns Summary of executed, completed, and failed tasks.
 */
export async function processJobQueue(
  workerId: string = `worker-${process.pid}`,
  batchSize: number = 10
): Promise<{ processed: number; completed: number; failed: number }> {
  let processed = 0;
  let completed = 0;
  let failed = 0;

  for (let i = 0; i < batchSize; i++) {
    const job = await jobRepo.claimNextJob(workerId);
    if (!job) {
      break; // No more pending jobs ready to execute
    }

    processed++;
    try {
      await executeJob(job);
      await jobRepo.completeJob(job.id);
      completed++;
    } catch (error: any) {
      failed++;
      await jobRepo.failJob(job.id, error);
    }
  }

  return { processed, completed, failed };
}
