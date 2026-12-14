/**
 * Rent_A_Basa - Audit Log & Admin Query Validators
 * File: src/server/validators/validators.audit.ts
 *
 * Description:
 *   Zod schemas for querying system audit trails and recording structured
 *   audit entries.
 *
 * Follows naming convention: foldername.filename.extension
 */

import { z } from "zod";

/**
 * Validation schema for querying system audit logs
 */
export const queryAuditLogsSchema = z.object({
  userId: z.string().uuid("User ID must be a valid UUID").optional(),
  entityType: z.string().max(64).optional(),
  entityId: z.string().max(128).optional(),
  action: z.string().max(64).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});

export type QueryAuditLogsInput = z.infer<typeof queryAuditLogsSchema>;

/**
 * Validation schema for inserting an audit log entry
 */
export const recordAuditLogSchema = z.object({
  userId: z.string().uuid("User ID must be a valid UUID").optional().nullable(),
  action: z.string().min(1).max(64),
  entityType: z.string().min(1).max(64),
  entityId: z.string().max(128).optional().nullable(),
  payload: z.record(z.string(), z.any()).optional().nullable(),
  ipAddress: z.string().max(45).optional().nullable(),
});

export type RecordAuditLogInput = z.infer<typeof recordAuditLogSchema>;
