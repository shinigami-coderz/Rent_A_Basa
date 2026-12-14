/**
 * Rent_A_Basa - Daily Background Maintenance Scheduler
 * File: src/server/lib/lib.scheduler.ts
 *
 * Ensures daily tasks (such as purging expired unverified email accounts)
 * execute once every 24 hours with PostgreSQL job-queue deduplication so server
 * restarts never lose state or duplicate daily runs.
 */

import { env } from "../config/config.env";
import { query } from "../db/db.client";
import * as jobRepo from "../db/repositories/repositories.job";
import * as jobService from "../services/services.job";

const ONE_HOUR_MS = 60 * 60 * 1000;
const INITIAL_DELAY_MS = 10 * 1000;

declare global {
  var __rentABasaDailySchedulerStarted: boolean | undefined;
}

/**
 * Checks whether `users.cleanup_unverified` has already executed within the past 24 hours.
 * If due, enqueues the job and runs the queue worker immediately.
 */
export async function runDailyUnverifiedCleanupIfDue(): Promise<{
  ran: boolean;
  reason?: string;
}> {
  const checkSql = `
    SELECT id FROM jobs
    WHERE type = 'users.cleanup_unverified'
      AND status IN ('pending', 'processing', 'completed')
      AND created_at > NOW() - INTERVAL '24 hours'
    LIMIT 1;
  `;

  const existing = await query<{ id: string }>(checkSql);
  if (existing.rows.length > 0) {
    return { ran: false, reason: "already_executed_within_24h" };
  }

  await jobRepo.enqueueJob({
    type: "users.cleanup_unverified",
    payload: { retentionHours: env.UNVERIFIED_ACCOUNT_RETENTION_HOURS },
  });

  await jobService.processJobQueue(`daily-scheduler-${process.pid}`, 5);
  return { ran: true };
}

/**
 * Starts the idempotent daily cleanup scheduler once per Node.js process.
 * Safe across Next.js hot reloads and test environments.
 */
export function startDailySchedulers(): void {
  if (!env.JOBS_ENABLED || env.NODE_ENV === "test") {
    return;
  }

  if (globalThis.__rentABasaDailySchedulerStarted) {
    return;
  }
  globalThis.__rentABasaDailySchedulerStarted = true;

  const tick = async () => {
    try {
      const outcome = await runDailyUnverifiedCleanupIfDue();
      if (outcome.ran) {
        console.log("🧹 [Scheduler] Daily unverified account cleanup completed.");
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      console.warn("⚠️ [Scheduler] Daily unverified cleanup skipped:", message);
    }
  };

  // Run first check shortly after boot, then check hourly for 24h due window
  const initTimer = setTimeout(tick, INITIAL_DELAY_MS);
  initTimer.unref?.();

  const intervalTimer = setInterval(tick, ONE_HOUR_MS);
  intervalTimer.unref?.();
}
