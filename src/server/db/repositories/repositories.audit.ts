/**
 * @file repositories.audit.ts
 * @description Database repository for append-only audit trail logging and system-wide analytics queries.
 *
 * Rules:
 *   - Strictly append-only: provides recordAuditLog, findAuditLogs, and getSystemAnalytics.
 *   - Parameterized queries to prevent SQL injection.
 *
 * Follows naming convention: foldername.filename.extension
 */

import { query } from "../db.client";
import {
  DbAuditLog,
  AuditLogWithUser,
  SystemAnalyticsSummary,
} from "../../types/types.audit";
import {
  RecordAuditLogInput,
  QueryAuditLogsInput,
} from "../../validators/validators.audit";

/**
 * Inserts an append-only audit log entry.
 *
 * @param input - The audit record payload.
 * @returns The created DbAuditLog record.
 */
export async function recordAuditLog(
  input: RecordAuditLogInput
): Promise<DbAuditLog> {
  const sql = `
    INSERT INTO audit_logs (
      user_id,
      action,
      entity_type,
      entity_id,
      payload,
      ip_address,
      created_at
    ) VALUES (
      $1,
      $2,
      $3,
      $4,
      $5,
      $6,
      NOW()
    )
    RETURNING *;
  `;

  const params = [
    input.userId || null,
    input.action,
    input.entityType,
    input.entityId || null,
    input.payload ? JSON.stringify(input.payload) : null,
    input.ipAddress ? input.ipAddress.slice(0, 45) : null,
  ];

  const result = await query<DbAuditLog>(sql, params);
  return result.rows[0];
}

/**
 * Queries audit logs with pagination and optional filters (userId, entityType, entityId, action).
 * Joins user profile information (name, email, role) when available.
 *
 * @param filters - Query filters and pagination limits.
 * @returns Paginated array of audit logs with total matching count.
 */
export async function findAuditLogs(
  filters: QueryAuditLogsInput
): Promise<{ items: AuditLogWithUser[]; total: number; limit: number; offset: number }> {
  const limit = Math.min(Math.max(filters.limit || 50, 1), 100);
  const offset = Math.max(filters.offset || 0, 0);

  const whereConditions: string[] = [];
  const queryParams: any[] = [];
  let paramIndex = 1;

  if (filters.userId) {
    whereConditions.push(`a.user_id = $${paramIndex}`);
    queryParams.push(filters.userId);
    paramIndex++;
  }

  if (filters.entityType) {
    whereConditions.push(`a.entity_type = $${paramIndex}`);
    queryParams.push(filters.entityType);
    paramIndex++;
  }

  if (filters.entityId) {
    whereConditions.push(`a.entity_id = $${paramIndex}`);
    queryParams.push(filters.entityId);
    paramIndex++;
  }

  if (filters.action) {
    whereConditions.push(`a.action = $${paramIndex}`);
    queryParams.push(filters.action);
    paramIndex++;
  }

  const whereClause =
    whereConditions.length > 0 ? `WHERE ${whereConditions.join(" AND ")}` : "";

  // 1. Total count
  const countSql = `SELECT COUNT(*)::int AS total FROM audit_logs a ${whereClause};`;
  const countResult = await query<{ total: number }>(countSql, queryParams);
  const total = countResult.rows[0]?.total || 0;

  // 2. Paginated rows with user details
  const itemsSql = `
    SELECT
      a.id,
      a.user_id,
      a.action,
      a.entity_type,
      a.entity_id,
      a.payload,
      a.ip_address,
      a.created_at,
      u.name AS user_name,
      u.email AS user_email,
      u.role AS user_role
    FROM audit_logs a
    LEFT JOIN users u ON u.id = a.user_id
    ${whereClause}
    ORDER BY a.created_at DESC
    LIMIT $${paramIndex} OFFSET $${paramIndex + 1};
  `;
  queryParams.push(limit, offset);

  const itemsResult = await query<AuditLogWithUser>(itemsSql, queryParams);

  return {
    items: itemsResult.rows,
    total,
    limit,
    offset,
  };
}

/**
 * Calculates platform-wide analytics and health metrics directly from database tables.
 *
 * @returns SystemAnalyticsSummary
 */
export async function getSystemAnalytics(): Promise<SystemAnalyticsSummary> {
  // 1. Users metrics
  const usersSql = `
    SELECT
      COUNT(*)::int AS total,
      COUNT(CASE WHEN role = 'tenant' THEN 1 END)::int AS tenants,
      COUNT(CASE WHEN role = 'landlord' THEN 1 END)::int AS landlords,
      COUNT(CASE WHEN role = 'admin' THEN 1 END)::int AS admins,
      COUNT(CASE WHEN email_verified = TRUE AND nid_verified = TRUE THEN 1 END)::int AS verified_count
    FROM users;
  `;
  const usersRes = await query<{
    total: number;
    tenants: number;
    landlords: number;
    admins: number;
    verified_count: number;
  }>(usersSql);
  const usersRow = usersRes.rows[0] || { total: 0, tenants: 0, landlords: 0, admins: 0, verified_count: 0 };

  // 2. Listings metrics
  const listingsSql = `
    SELECT
      COUNT(*)::int AS total,
      COUNT(CASE WHEN status = 'active' THEN 1 END)::int AS active,
      COUNT(CASE WHEN status = 'rented' THEN 1 END)::int AS rented
    FROM listings;
  `;
  const listingsRes = await query<{ total: number; active: number; rented: number }>(listingsSql);
  const listingsRow = listingsRes.rows[0] || { total: 0, active: 0, rented: 0 };

  // 3. Agreements metrics
  const agreementsSql = `
    SELECT
      COUNT(*)::int AS total,
      COUNT(CASE WHEN status = 'draft' THEN 1 END)::int AS draft,
      COUNT(CASE WHEN status = 'locked' THEN 1 END)::int AS locked,
      COUNT(CASE WHEN status = 'completed' THEN 1 END)::int AS completed
    FROM agreements;
  `;
  const agreementsRes = await query<{ total: number; draft: number; locked: number; completed: number }>(agreementsSql);
  const agreementsRow = agreementsRes.rows[0] || { total: 0, draft: 0, locked: 0, completed: 0 };

  // 4. Payments metrics
  const paymentsSql = `
    SELECT
      COUNT(*)::int AS total_recorded_count,
      COUNT(CASE WHEN status = 'confirmed' THEN 1 END)::int AS confirmed_count,
      COUNT(CASE WHEN status = 'disputed' THEN 1 END)::int AS disputed_count,
      COALESCE(SUM(amount_bdt), 0)::float AS total_recorded_bdt
    FROM payments;
  `;
  const paymentsRes = await query<{
    total_recorded_count: number;
    confirmed_count: number;
    disputed_count: number;
    total_recorded_bdt: number;
  }>(paymentsSql);
  const paymentsRow = paymentsRes.rows[0] || { total_recorded_count: 0, confirmed_count: 0, disputed_count: 0, total_recorded_bdt: 0 };

  // 5. Settlements metrics
  const settlementsSql = `
    SELECT
      (SELECT COUNT(*)::int FROM deduction_proposals) AS total_proposals,
      COUNT(CASE WHEN status = 'settled' THEN 1 END)::int AS settled_count
    FROM settlements;
  `;
  const settlementsRes = await query<{ total_proposals: number; settled_count: number }>(settlementsSql);
  const settlementsRow = settlementsRes.rows[0] || { total_proposals: 0, settled_count: 0 };

  // 6. Reviews metrics
  const reviewsSql = `
    SELECT
      COUNT(*)::int AS total_count,
      COALESCE(AVG(rating), 0)::float AS avg_rating
    FROM reviews;
  `;
  const reviewsRes = await query<{ total_count: number; avg_rating: number }>(reviewsSql);
  const reviewsRow = reviewsRes.rows[0] || { total_count: 0, avg_rating: 0 };

  // 7. Background jobs health metrics
  const jobsSql = `
    SELECT
      COUNT(CASE WHEN status = 'pending' THEN 1 END)::int AS pending_jobs,
      COUNT(CASE WHEN status = 'failed' THEN 1 END)::int AS failed_jobs
    FROM jobs;
  `;
  const jobsRes = await query<{ pending_jobs: number; failed_jobs: number }>(jobsSql);
  const jobsRow = jobsRes.rows[0] || { pending_jobs: 0, failed_jobs: 0 };

  return {
    users: {
      total: usersRow.total,
      tenants: usersRow.tenants,
      landlords: usersRow.landlords,
      admins: usersRow.admins,
      verifiedCount: usersRow.verified_count,
    },
    listings: {
      total: listingsRow.total,
      active: listingsRow.active,
      rented: listingsRow.rented,
    },
    agreements: {
      total: agreementsRow.total,
      draft: agreementsRow.draft,
      locked: agreementsRow.locked,
      completed: agreementsRow.completed,
    },
    payments: {
      totalRecordedCount: paymentsRow.total_recorded_count,
      confirmedCount: paymentsRow.confirmed_count,
      disputedCount: paymentsRow.disputed_count,
      totalRecordedBdt: paymentsRow.total_recorded_bdt,
    },
    settlements: {
      totalProposals: settlementsRow.total_proposals,
      settledCount: settlementsRow.settled_count,
    },
    reviews: {
      totalCount: reviewsRow.total_count,
      averagePlatformScore: Math.round(reviewsRow.avg_rating * 10) / 10,
    },
    systemHealth: {
      databaseConnected: true,
      pendingJobsCount: jobsRow.pending_jobs,
      failedJobsCount: jobsRow.failed_jobs,
    },
  };
}
