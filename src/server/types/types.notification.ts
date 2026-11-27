/**
 * Rent_A_Basa - Reminders, Notifications & Scheduled Jobs Domain Types
 * File: src/server/types/types.notification.ts
 *
 * Description:
 *   Domain interfaces and types for automated milestone reminders, in-app
 *   and email alerts, deduplication keys, and the background job queue.
 *
 * Rules:
 *   - Hard Rule 1 (No money movement: alerts and notifications only).
 *   - Idempotency: dedupe_key prevents spamming the user across cron cycles.
 *
 * Follows naming convention: foldername.filename.extension
 */

/**
 * Supported reminder kinds derived from tenancy milestones
 */
export type ReminderKind =
  | "rent_due"
  | "rent_overdue"
  | "renewal"
  | "notice_deadline"
  | "pending_signature"
  | "pending_confirmation";

/**
 * Reminder lifecycle status
 */
export type ReminderStatus = "scheduled" | "sent" | "cancelled";

/**
 * Supported notification delivery channels
 */
export type NotificationChannel = "in_app" | "email";

/**
 * Notification dispatch status
 */
export type NotificationStatus = "queued" | "sent" | "failed" | "read";

/**
 * Standard notification alert types
 */
export type NotificationType =
  | "RENT_DUE"
  | "RENT_OVERDUE"
  | "PAYMENT_RECORDED"
  | "PAYMENT_CONFIRMED"
  | "PAYMENT_DISPUTED"
  | "AGREEMENT_CONFIRMED"
  | "AGREEMENT_PENDING_SIGNATURE"
  | "AGREEMENT_LOCKED"
  | "DEDUCTION_PROPOSED"
  | "SETTLEMENT_SIGNED"
  | "COMMUNITY_NOTICE";

/**
 * Background job queue processing status
 */
export type JobStatus = "pending" | "processing" | "completed" | "failed";

/**
 * Standard cron job task identifiers
 */
export type JobType =
  | "reminders.scan"
  | "notifications.dispatch"
  | "payments.status_check"
  | "users.cleanup_unverified";

/**
 * Represents a row in the `reminders` table
 */
export interface DbReminder {
  id: string;
  agreement_id: string;
  kind: ReminderKind;
  target_user_id: string;
  target_date: string;
  send_at: Date;
  status: ReminderStatus;
  dedupe_key: string;
  created_at: Date;
  updated_at: Date;
}

/**
 * Represents a row in the `notifications` table
 */
export interface DbNotification {
  id: string;
  user_id: string;
  channel: NotificationChannel;
  type: string;
  title: string;
  message: string;
  payload: Record<string, any>;
  dedupe_key: string | null;
  status: NotificationStatus;
  attempts: number;
  last_error: string | null;
  sent_at: Date | null;
  read_at: Date | null;
  created_at: Date;
  updated_at: Date;
}

/**
 * Represents a row in the `jobs` table
 */
export interface DbJob {
  id: string;
  type: string;
  payload: Record<string, any>;
  run_at: Date;
  status: JobStatus;
  attempts: number;
  max_attempts: number;
  last_error: string | null;
  locked_by: string | null;
  locked_at: Date | null;
  created_at: Date;
  updated_at: Date;
}

/**
 * Notification row joined with recipient profile metadata
 */
export interface NotificationWithUser extends DbNotification {
  user_name: string;
  user_email: string;
}

/**
 * Notification summary for user inbox
 */
export interface NotificationSummary {
  items: DbNotification[];
  unread_count: number;
  total: number;
  limit: number;
  offset: number;
}
