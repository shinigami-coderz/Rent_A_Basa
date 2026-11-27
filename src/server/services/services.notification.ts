/**
 * @file services.notification.ts
 * @description Domain services for dispatching, querying, and reading notifications in Rent_A_Basa.
 * Handles in-app notification creation, unread counting, batch read marking, and asynchronous dispatching.
 *
 * Complies with:
 *   - Hard Rule 1 (No money movement: alerts and notifications only)
 *   - Idempotency via deduplication keys
 *
 * Follows naming convention: foldername.filename.extension
 */

import * as notificationRepo from "../db/repositories/repositories.notification";
import * as jobRepo from "../db/repositories/repositories.job";
import { findUserById } from "../db/repositories/repositories.user";
import { sendNotificationEmail } from "../lib/lib.email";
import {
  DbNotification,
  NotificationSummary,
  NotificationChannel,
  NotificationStatus,
} from "../types/types.notification";
import {
  CreateNotificationInput,
  QueryNotificationsInput,
} from "../validators/validators.notification";

/**
 * Creates and queues a new notification for a user.
 * If the notification channel is 'email', enqueues a background dispatch job.
 *
 * @param input - The validated notification payload.
 * @returns The newly created DbNotification.
 */
export async function sendNotification(
  input: Omit<CreateNotificationInput, "payload"> & { payload?: Record<string, any> }
): Promise<DbNotification> {
  const notification = await notificationRepo.createNotification({
    ...input,
    payload: input.payload || {},
  });

  // If email or asynchronous processing is needed, queue a background task
  if (notification.channel === "email") {
    await jobRepo.enqueueJob({
      type: "notifications.dispatch",
      payload: {
        notificationId: notification.id,
      },
    });
  }

  return notification;
}

/**
 * Retrieves paginated notifications and unread counts for a user.
 *
 * @param userId - Recipient user UUID.
 * @param query - Query filter parameters (channel, limit, offset, unreadOnly).
 * @returns NotificationSummary containing records and total unread count.
 */
export async function getUserNotifications(
  userId: string,
  query: QueryNotificationsInput & { unreadOnly?: boolean }
): Promise<NotificationSummary> {
  return await notificationRepo.findNotificationsForUser(userId, {
    channel: query.channel as NotificationChannel | undefined,
    unreadOnly: query.unreadOnly || query.status === "queued",
    limit: query.limit,
    offset: query.offset,
  });
}

/**
 * Marks a batch of notifications as read for a given user.
 *
 * @param userId - Owner user UUID.
 * @param notificationIds - List of notification UUIDs to mark.
 * @returns Number of notifications updated.
 */
export async function markNotificationsRead(
  userId: string,
  notificationIds: string[]
): Promise<{ updatedCount: number }> {
  const count = await notificationRepo.markNotificationsAsRead(
    userId,
    notificationIds
  );
  return { updatedCount: count };
}

/**
 * Marks all unread in-app notifications as read for a given user.
 *
 * @param userId - Owner user UUID.
 * @returns Number of notifications updated.
 */
export async function markAllNotificationsRead(
  userId: string
): Promise<{ updatedCount: number }> {
  const count = await notificationRepo.markNotificationsAsRead(userId);
  return { updatedCount: count };
}

/**
 * Dispatches an email notification (mock/adapter integration).
 * In production, this integrates with SMTP/SES/SendGrid.
 *
 * @param notificationId - Notification UUID to dispatch.
 */
export async function dispatchNotification(
  notificationId: string
): Promise<DbNotification> {
  const notification = await notificationRepo.findNotificationById(notificationId);
  if (!notification) {
    throw new Error(`Notification not found: ${notificationId}`);
  }

  if (notification.status === "sent" || notification.status === "read") {
    return notification;
  }

  try {
    if (notification.channel === "email") {
      const recipient = await findUserById(notification.user_id);
      if (!recipient?.email) {
        throw new Error(`Recipient user or email not found for notification ${notificationId}`);
      }
      const sendResult = await sendNotificationEmail(
        recipient.email,
        notification.title,
        notification.message
      );
      if (!sendResult.success) {
        throw new Error(sendResult.error || "SMTP notification delivery failed");
      }
    }

    const updated = await notificationRepo.updateNotificationStatus(
      notificationId,
      "sent"
    );
    return updated!;
  } catch (error: any) {
    await notificationRepo.updateNotificationStatus(
      notificationId,
      "failed",
      error?.message || "Failed to dispatch notification"
    );
    throw error;
  }
}
