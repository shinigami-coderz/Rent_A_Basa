/**
 * @file repositories.notification.ts
 * @description Database repository for in-app and email notifications and deduplicated tenancy reminders in Rent_A_Basa.
 * Provides atomic inserts, paginated user fetching, unread tracking, batch read marking, and due reminder scanning.
 * All functions strictly follow SQL parameterization and domain typing.
 */

import { query } from "../db.client";
import {
  DbNotification,
  DbReminder,
  NotificationSummary,
  NotificationChannel,
  NotificationStatus,
  ReminderKind,
  ReminderStatus,
} from "../../types/types.notification";
import { CreateNotificationInput } from "../../validators/validators.notification";

/**
 * Inserts a new notification record into the notifications table.
 *
 * @param input - The payload containing recipient user ID, channel, type, title, message, payload, dedupeKey.
 * @returns The newly created DbNotification row.
 */
export async function createNotification(
  input: CreateNotificationInput
): Promise<DbNotification> {
  const sql = `
    INSERT INTO notifications (
      user_id,
      channel,
      type,
      title,
      message,
      payload,
      dedupe_key,
      status,
      created_at,
      updated_at
    ) VALUES (
      $1,
      $2,
      $3,
      $4,
      $5,
      $6,
      $7,
      'queued',
      NOW(),
      NOW()
    )
    RETURNING *;
  `;

  const params = [
    input.userId,
    input.channel || "in_app",
    input.type,
    input.title,
    input.message,
    JSON.stringify(input.payload || {}),
    input.dedupeKey || null,
  ];

  const result = await query<DbNotification>(sql, params);
  return result.rows[0];
}

/**
 * Finds a notification by its unique ID.
 *
 * @param id - Notification UUID.
 * @returns The notification record or null if not found.
 */
export async function findNotificationById(
  id: string
): Promise<DbNotification | null> {
  const sql = `
    SELECT *
    FROM notifications
    WHERE id = $1;
  `;

  const result = await query<DbNotification>(sql, [id]);
  return result.rows[0] || null;
}

/**
 * Fetches notifications for a specific user with pagination, optional unread filtering, and channel filtering.
 * Also retrieves the total unread count for the user.
 *
 * @param userId - Recipient user UUID.
 * @param options - Pagination and filter parameters.
 * @returns NotificationSummary with paginated items, total unread count, and page info.
 */
export async function findNotificationsForUser(
  userId: string,
  options: {
    channel?: NotificationChannel;
    unreadOnly?: boolean;
    limit?: number;
    offset?: number;
  } = {}
): Promise<NotificationSummary> {
  const limit = Math.min(Math.max(options.limit || 20, 1), 100);
  const offset = Math.max(options.offset || 0, 0);

  const whereConditions: string[] = ["user_id = $1"];
  const queryParams: any[] = [userId];
  let paramIndex = 2;

  if (options.channel) {
    whereConditions.push(`channel = $${paramIndex}`);
    queryParams.push(options.channel);
    paramIndex++;
  }

  if (options.unreadOnly) {
    whereConditions.push("read_at IS NULL");
  }

  const whereClause = whereConditions.join(" AND ");

  // 1. Fetch unread count for user across all in-app notifications
  const unreadCountSql = `
    SELECT COUNT(*)::int AS unread_count
    FROM notifications
    WHERE user_id = $1 AND read_at IS NULL AND channel = 'in_app';
  `;
  const unreadResult = await query<{ unread_count: number }>(unreadCountSql, [
    userId,
  ]);
  const unreadCount = unreadResult.rows[0]?.unread_count || 0;

  // 2. Fetch total matching records
  const totalCountSql = `
    SELECT COUNT(*)::int AS total
    FROM notifications
    WHERE ${whereClause};
  `;
  const totalResult = await query<{ total: number }>(totalCountSql, queryParams);
  const total = totalResult.rows[0]?.total || 0;

  // 3. Fetch paginated records
  const itemsSql = `
    SELECT *
    FROM notifications
    WHERE ${whereClause}
    ORDER BY created_at DESC
    LIMIT $${paramIndex} OFFSET $${paramIndex + 1};
  `;
  queryParams.push(limit, offset);

  const itemsResult = await query<DbNotification>(itemsSql, queryParams);

  return {
    items: itemsResult.rows,
    unread_count: unreadCount,
    total,
    limit,
    offset,
  };
}

/**
 * Marks specified notification IDs as read for a given user.
 * If notificationIds is empty or not provided, marks ALL unread notifications for the user as read.
 *
 * @param userId - The user ID who owns the notifications.
 * @param notificationIds - Optional list of notification IDs to mark.
 * @returns Number of notifications updated.
 */
export async function markNotificationsAsRead(
  userId: string,
  notificationIds?: string[]
): Promise<number> {
  if (notificationIds && notificationIds.length > 0) {
    const sql = `
      UPDATE notifications
      SET
        read_at = NOW(),
        status = 'read',
        updated_at = NOW()
      WHERE user_id = $1
        AND id = ANY($2::uuid[])
        AND read_at IS NULL;
    `;
    const result = await query(sql, [userId, notificationIds]);
    return result.rowCount ?? 0;
  } else {
    const sql = `
      UPDATE notifications
      SET
        read_at = NOW(),
        status = 'read',
        updated_at = NOW()
      WHERE user_id = $1
        AND read_at IS NULL;
    `;
    const result = await query(sql, [userId]);
    return result.rowCount ?? 0;
  }
}

/**
 * Updates the delivery status of a notification (e.g. marked sent or failed).
 *
 * @param id - Notification UUID.
 * @param status - Updated status ('sent' | 'failed').
 * @param error - Error message if failed.
 */
export async function updateNotificationStatus(
  id: string,
  status: NotificationStatus,
  error?: string
): Promise<DbNotification | null> {
  const sql = `
    UPDATE notifications
    SET
      status = $2,
      last_error = $3,
      sent_at = CASE WHEN $2 = 'sent' THEN NOW() ELSE sent_at END,
      attempts = attempts + 1,
      updated_at = NOW()
    WHERE id = $1
    RETURNING *;
  `;

  const result = await query<DbNotification>(sql, [
    id,
    status,
    error || null,
  ]);
  return result.rows[0] || null;
}

/**
 * Creates a scheduled reminder with ON CONFLICT (dedupe_key) DO NOTHING to prevent duplicate sends.
 *
 * @param input - The reminder creation input.
 * @returns The created DbReminder, or null if a record with the same dedupe_key already exists.
 */
export async function createReminder(input: {
  agreementId: string;
  kind: ReminderKind;
  targetUserId: string;
  targetDate: string;
  sendAt: Date;
  dedupeKey: string;
}): Promise<DbReminder | null> {
  const sql = `
    INSERT INTO reminders (
      agreement_id,
      kind,
      target_user_id,
      target_date,
      send_at,
      status,
      dedupe_key,
      created_at,
      updated_at
    ) VALUES (
      $1,
      $2,
      $3,
      $4,
      $5,
      'scheduled',
      $6,
      NOW(),
      NOW()
    )
    ON CONFLICT (dedupe_key) DO NOTHING
    RETURNING *;
  `;

  const params = [
    input.agreementId,
    input.kind,
    input.targetUserId,
    input.targetDate,
    input.sendAt.toISOString(),
    input.dedupeKey,
  ];

  const result = await query<DbReminder>(sql, params);
  return result.rows[0] || null;
}

/**
 * Finds due reminders that are scheduled and whose send_at is less than or equal to now.
 *
 * @param targetDate - Upper date limit (e.g. current timestamp or target date).
 * @param limit - Max records to return.
 * @returns Array of scheduled DbReminders.
 */
export async function findDueReminders(
  targetDate: Date = new Date(),
  limit: number = 100
): Promise<DbReminder[]> {
  const sql = `
    SELECT *
    FROM reminders
    WHERE status = 'scheduled'
      AND send_at <= $1
    ORDER BY send_at ASC
    LIMIT $2;
  `;

  const result = await query<DbReminder>(sql, [targetDate.toISOString(), limit]);
  return result.rows;
}

/**
 * Updates the status of a reminder (e.g. 'sent' or 'cancelled').
 *
 * @param id - Reminder UUID.
 * @param status - Updated ReminderStatus.
 */
export async function updateReminderStatus(
  id: string,
  status: ReminderStatus
): Promise<DbReminder | null> {
  const sql = `
    UPDATE reminders
    SET
      status = $2,
      updated_at = NOW()
    WHERE id = $1
    RETURNING *;
  `;

  const result = await query<DbReminder>(sql, [id, status]);
  return result.rows[0] || null;
}
