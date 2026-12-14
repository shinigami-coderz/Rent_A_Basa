/**
 * Rent_A_Basa - Notifications & Job Queue Request Validators
 * File: src/server/validators/validators.notification.ts
 *
 * Description:
 *   Zod schemas for querying alerts, marking notifications as read,
 *   dispatching manual notifications, and enqueuing background tasks.
 *
 * Follows naming convention: foldername.filename.extension
 */

import { z } from "zod";

/**
 * Validation schema for creating/queueing a notification
 */
export const createNotificationSchema = z.object({
  userId: z.string().uuid("User ID must be a valid UUID"),
  channel: z.enum(["in_app", "email"]).default("in_app"),
  type: z
    .string()
    .min(3, "Notification type must be at least 3 characters")
    .max(50, "Notification type cannot exceed 50 characters"),
  title: z
    .string()
    .min(1, "Notification title is required")
    .max(255, "Notification title cannot exceed 255 characters"),
  message: z
    .string()
    .min(1, "Notification message is required")
    .max(2000, "Notification message cannot exceed 2000 characters"),
  payload: z.record(z.string(), z.any()).optional().default({}),
  dedupeKey: z
    .string()
    .max(255, "Dedupe key cannot exceed 255 characters")
    .optional()
    .nullable(),
});

export type CreateNotificationInput = z.infer<typeof createNotificationSchema>;

/**
 * Validation schema for querying user notifications
 */
export const queryNotificationsSchema = z.object({
  status: z.enum(["queued", "sent", "failed", "read"]).optional(),
  channel: z.enum(["in_app", "email"]).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

export type QueryNotificationsInput = z.infer<typeof queryNotificationsSchema>;

/**
 * Validation schema for marking notifications as read
 */
export const markNotificationReadSchema = z.object({
  notificationIds: z
    .array(z.string().uuid("Notification ID must be a valid UUID"))
    .min(1, "At least one notification ID is required"),
});

export type MarkNotificationReadInput = z.infer<
  typeof markNotificationReadSchema
>;

/**
 * Validation schema for enqueuing a background task
 */
export const enqueueJobSchema = z.object({
  type: z
    .string()
    .min(3, "Job type must be at least 3 characters")
    .max(50, "Job type cannot exceed 50 characters"),
  payload: z.record(z.string(), z.any()).optional().default({}),
  runAt: z.coerce.date().optional(),
});

export type EnqueueJobInput = z.infer<typeof enqueueJobSchema>;
