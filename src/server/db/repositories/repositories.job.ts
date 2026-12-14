/**
 * @file repositories.job.ts
 * @description Background task queue repository for Rent_A_Basa using Postgres atomic locking (`FOR UPDATE SKIP LOCKED`).
 * Enables reliable async job processing, bounded retries, and exponential backoff for notifications, rent checks, and hash syncs.
 */

import { query, withTransaction } from "../db.client";
import { DbJob, JobStatus } from "../../types/types.notification";
import { EnqueueJobInput } from "../../validators/validators.notification";

/**
 * Enqueues a new background task into the `jobs` table.
 *
 * @param input - The payload defining task type, JSON payload, run_at timestamp, and max attempts.
 * @param maxAttempts - Optional maximum retry count (defaults to 3).
 * @returns The newly created DbJob row.
 */
export async function enqueueJob(
  input: EnqueueJobInput,
  maxAttempts: number = 3
): Promise<DbJob> {
  const sql = `
    INSERT INTO jobs (
      type,
      payload,
      status,
      attempts,
      max_attempts,
      run_at,
      created_at,
      updated_at
    ) VALUES (
      $1,
      $2,
      'pending',
      0,
      $3,
      $4,
      NOW(),
      NOW()
    )
    RETURNING *;
  `;

  const runAt = input.runAt ? new Date(input.runAt).toISOString() : new Date().toISOString();

  const result = await query<DbJob>(sql, [
    input.type,
    JSON.stringify(input.payload || {}),
    maxAttempts,
    runAt,
  ]);

  return result.rows[0];
}

/**
 * Atomically claims the next executable job for a specific worker using `FOR UPDATE SKIP LOCKED`.
 * Finds the earliest job where status is 'pending' and run_at <= NOW().
 * Updates status to 'processing', records locked_by and locked_at, and increments attempts count.
 *
 * @param workerId - Unique identifier of the processing worker/process.
 * @returns The locked DbJob or null if no pending jobs are available.
 */
export async function claimNextJob(
  workerId: string
): Promise<DbJob | null> {
  return await withTransaction(async (client: any) => {
    // 1. Select the next pending job with row-level lock skipping locked rows
    const selectSql = `
      SELECT id
      FROM jobs
      WHERE status = 'pending'
        AND run_at <= NOW()
      ORDER BY run_at ASC, id ASC
      LIMIT 1
      FOR UPDATE SKIP LOCKED;
    `;

    const selectResult = await client.query(selectSql);
    if (selectResult.rows.length === 0) {
      return null;
    }

    const jobId = selectResult.rows[0].id;

    // 2. Lock and transition job to 'processing'
    const updateSql = `
      UPDATE jobs
      SET
        status = 'processing',
        attempts = attempts + 1,
        locked_at = NOW(),
        locked_by = $2,
        updated_at = NOW()
      WHERE id = $1
      RETURNING *;
    `;

    const updateResult = await client.query(updateSql, [jobId, workerId]);
    return updateResult.rows[0] || null;
  });
}

/**
 * Marks a running job as successfully completed.
 *
 * @param jobId - The job UUID.
 * @returns The updated DbJob row.
 */
export async function completeJob(
  jobId: string
): Promise<DbJob | null> {
  const sql = `
    UPDATE jobs
    SET
      status = 'completed',
      locked_at = NULL,
      locked_by = NULL,
      updated_at = NOW()
    WHERE id = $1
    RETURNING *;
  `;

  const result = await query<DbJob>(sql, [jobId]);
  return result.rows[0] || null;
}

/**
 * Handles job failure with retry scheduling and exponential backoff.
 * If attempts >= max_attempts, marks the job as 'failed'.
 * Otherwise, schedules retry with exponential backoff (e.g. 2^attempts * 10 seconds).
 *
 * @param jobId - The job UUID.
 * @param error - Error message or object describing the failure.
 * @param retryDelaySeconds - Optional manual override for retry delay in seconds.
 * @returns The updated DbJob row.
 */
export async function failJob(
  jobId: string,
  error: string | Error,
  retryDelaySeconds?: number
): Promise<DbJob | null> {
  const errorMessage = error instanceof Error ? error.message : String(error);

  // Fetch current attempts & max_attempts
  const fetchSql = `
    SELECT attempts, max_attempts FROM jobs WHERE id = $1;
  `;
  const fetchResult = await query<{ attempts: number; max_attempts: number }>(fetchSql, [jobId]);

  if (fetchResult.rows.length === 0) {
    return null;
  }

  const { attempts, max_attempts } = fetchResult.rows[0];
  const isExhausted = attempts >= max_attempts;

  if (isExhausted) {
    const failSql = `
      UPDATE jobs
      SET
        status = 'failed',
        last_error = $2,
        locked_at = NULL,
        locked_by = NULL,
        updated_at = NOW()
      WHERE id = $1
      RETURNING *;
    `;
    const result = await query<DbJob>(failSql, [jobId, errorMessage]);
    return result.rows[0] || null;
  } else {
    // Exponential backoff: base 10s * 2^(attempts - 1)
    const delay = retryDelaySeconds !== undefined
      ? retryDelaySeconds
      : Math.min(10 * Math.pow(2, Math.max(0, attempts - 1)), 3600); // capped at 1 hour

    const retrySql = `
      UPDATE jobs
      SET
        status = 'pending',
        last_error = $2,
        locked_at = NULL,
        locked_by = NULL,
        run_at = NOW() + ($3 || ' seconds')::interval,
        updated_at = NOW()
      WHERE id = $1
      RETURNING *;
    `;

    const result = await query<DbJob>(retrySql, [jobId, errorMessage, delay]);
    return result.rows[0] || null;
  }
}

/**
 * Finds a job by its unique ID.
 *
 * @param id - Job UUID.
 * @returns The job record or null if not found.
 */
export async function findJobById(
  id: string
): Promise<DbJob | null> {
  const sql = `
    SELECT *
    FROM jobs
    WHERE id = $1;
  `;

  const result = await query<DbJob>(sql, [id]);
  return result.rows[0] || null;
}
