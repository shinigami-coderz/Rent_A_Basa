/**
 * Rent_A_Basa - Audit Log & Admin Analytics Domain Types
 * File: src/server/types/types.audit.ts
 *
 * Description:
 *   Domain types and interfaces for the append-only audit trail, administrative
 *   compliance monitoring, user account statuses, and system platform analytics.
 *
 * Rules:
 *   - Audit logs are strictly append-only (no update/delete path).
 *   - Hard Rule 1 (No money movement: metrics record counts and recorded amounts only).
 *
 * Follows naming convention: foldername.filename.extension
 */

/**
 * Standard audit actions logged across the tenancy lifecycle
 */
export type AuditAction =
  | "AUTH_SIGNUP"
  | "AUTH_LOGIN"
  | "AUTH_LOGOUT"
  | "LISTING_CREATED"
  | "LISTING_UPDATED"
  | "LISTING_DEACTIVATED"
  | "AGREEMENT_DRAFTED"
  | "AGREEMENT_CONFIRMED"
  | "AGREEMENT_SIGNED"
  | "AGREEMENT_LOCKED"
  | "CONDITION_LOG_SUBMITTED"
  | "CONDITION_LOG_CONFIRMED"
  | "PAYMENT_RECORDED"
  | "PAYMENT_CONFIRMED"
  | "PAYMENT_DISPUTED"
  | "DEDUCTION_PROPOSED"
  | "DEDUCTION_RESPONDED"
  | "SETTLEMENT_SIGNED"
  | "REVIEW_SUBMITTED"
  | "REVIEW_MODERATED"
  | "COMMUNITY_CREATED"
  | "NOTICE_PUBLISHED"
  | "ADMIN_ACTION";

/**
 * Target entity types recorded in audit entries
 */
export type AuditEntityType =
  | "user"
  | "listing"
  | "agreement"
  | "condition_log"
  | "payment"
  | "deduction_proposal"
  | "settlement"
  | "review"
  | "community"
  | "system";

/**
 * Represents a row in the `audit_logs` table
 */
export interface DbAuditLog {
  id: string;
  user_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  payload: Record<string, any> | null;
  ip_address: string | null;
  created_at: Date;
}

/**
 * Audit log entry joined with user profile info
 */
export interface AuditLogWithUser extends DbAuditLog {
  user_name?: string | null;
  user_email?: string | null;
  user_role?: string | null;
}

/**
 * Platform system-wide high-level metrics & health summary
 */
export interface SystemAnalyticsSummary {
  users: {
    total: number;
    tenants: number;
    landlords: number;
    admins: number;
    verifiedCount: number;
  };
  listings: {
    total: number;
    active: number;
    rented: number;
  };
  agreements: {
    total: number;
    draft: number;
    locked: number;
    completed: number;
  };
  payments: {
    totalRecordedCount: number;
    confirmedCount: number;
    disputedCount: number;
    totalRecordedBdt: number;
  };
  settlements: {
    totalProposals: number;
    settledCount: number;
  };
  reviews: {
    totalCount: number;
    averagePlatformScore: number;
  };
  systemHealth: {
    databaseConnected: boolean;
    pendingJobsCount: number;
    failedJobsCount: number;
  };
}
