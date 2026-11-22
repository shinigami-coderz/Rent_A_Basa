/**
 * Rent_A_Basa - Condition Log Domain Services & Integrity Computation
 * File: src/server/services/services.condition.ts
 *
 * Description:
 *   Domain service managing move-in and move-out condition inspection logs:
 *     1. Submitting condition inspection evidence with SHA-256 media digests.
 *     2. Computing RFC 8785 canonical hash across areas, ratings, and photos.
 *     3. Counterparty review and mutual confirmation.
 *     4. Activating Hard Rule 6 immutability and recording audit logs.
 *     5. Off-chain tamper-evidence verification.
 *
 * Complies with:
 *   - Hard Rule 4 (Zero AI: Human evidence-backed inspection logs)
 *   - Hard Rule 6 (Confirmed condition logs have no update path)
 *   - Hard Rule 9 (Honest tamper-evidence reporting)
 *
 * Follows naming convention: foldername.filename.extension
 */

import {
  createConditionLog,
  findConditionLogById,
  findConditionLogsForAgreement,
  confirmConditionLog,
} from "../db/repositories/repositories.condition";
import { findAgreementById } from "../db/repositories/repositories.agreement";
import { recordAuditLog } from "../db/repositories/repositories.user";
import { hashSha256 } from "../lib/lib.hasher";
import { canonicalizeJson } from "../lib/lib.canonical-json";
import {
  CreateConditionLogInput,
  createConditionLogSchema,
} from "../validators/validators.condition";
import {
  ConditionLogWithPhotos,
  DbConditionLog,
} from "../types/types.condition";

/**
 * Computes a deterministic RFC 8785 canonical hash for a condition log's evidence items.
 *
 * @param kind - 'move_in' or 'move_out'
 * @param photos - Array of area photo evidence items
 * @returns 0x-prefixed 66-character bytes32 hash
 */
export function hashConditionLogEvidence(
  kind: string,
  photos: Array<{
    areaName: string;
    conditionRating: string;
    sha256Hash: string;
    url: string;
  }>
): string {
  const normalizedEvidence = {
    kind,
    photos: photos.map((p) => ({
      areaName: p.areaName.trim(),
      conditionRating: p.conditionRating,
      sha256Hash: p.sha256Hash.toLowerCase().trim(),
      url: p.url.trim(),
    })),
  };

  const canonicalJson = canonicalizeJson(normalizedEvidence);
  const digest = hashSha256(canonicalJson);
  return `0x${digest}`;
}

/**
 * Submits a new move-in or move-out condition inspection log.
 *
 * @param userId - Requesting user UUID (must be landlord or tenant)
 * @param agreementId - Agreement UUID
 * @param input - Condition inspection payload with photos
 * @param auditContext - IP and user agent for audit logging
 * @returns ConditionLogWithPhotos
 */
export async function submitConditionLog(
  userId: string,
  agreementId: string,
  input: CreateConditionLogInput,
  auditContext?: { ipAddress?: string; userAgent?: string }
): Promise<ConditionLogWithPhotos> {
  // Validate input schema
  const validated = createConditionLogSchema.parse(input);

  // Validate agreement exists and caller is a participant
  const agreement = await findAgreementById(agreementId);
  if (!agreement) {
    throw new Error(`Agreement with ID '${agreementId}' not found`);
  }

  if (userId !== agreement.landlord_id && userId !== agreement.tenant_id) {
    throw new Error("Unauthorized: Only agreement participants can submit condition logs");
  }

  // Compute canonical inspection hash
  const logHash = hashConditionLogEvidence(validated.kind, validated.photos);

  // Persist condition log and photos atomically
  const created = await createConditionLog(
    agreementId,
    userId,
    validated,
    logHash
  );

  // Audit trail entry
  await recordAuditLog({
    userId,
    action: "CONDITION_LOG_CREATED",
    entityType: "condition_log",
    entityId: created.id,
    payload: {
      agreementId,
      kind: created.kind,
      photoCount: validated.photos.length,
      logHash: created.log_hash,
    },
    ipAddress: auditContext?.ipAddress,
  });

  return created;
}

/**
 * Retrieves all condition logs for an agreement.
 * Caller must be landlord or tenant of the agreement.
 *
 * @param userId - Caller UUID
 * @param agreementId - Agreement UUID
 * @returns Array of ConditionLogWithPhotos
 */
export async function getConditionLogsForAgreement(
  userId: string,
  agreementId: string
): Promise<ConditionLogWithPhotos[]> {
  const agreement = await findAgreementById(agreementId);
  if (!agreement) {
    throw new Error(`Agreement with ID '${agreementId}' not found`);
  }

  if (userId !== agreement.landlord_id && userId !== agreement.tenant_id) {
    throw new Error("Unauthorized: Only contract participants can view condition logs");
  }

  return findConditionLogsForAgreement(agreementId);
}

/**
 * Confirms a condition log by the counterparty (e.g., Tenant confirms Landlord log).
 * Activates the PostgreSQL immutability trigger per Hard Rule 6.
 *
 * @param userId - Caller UUID (must be the other party, not the original author)
 * @param logId - Condition log UUID
 * @param auditContext - IP for audit logging
 * @returns Updated DbConditionLog
 */
export async function confirmConditionInspection(
  userId: string,
  logId: string,
  auditContext?: { ipAddress?: string }
): Promise<DbConditionLog> {
  const log = await findConditionLogById(logId);
  if (!log) {
    throw new Error(`Condition log with ID '${logId}' not found`);
  }

  if (log.status === "confirmed") {
    throw new Error("Condition log is already confirmed and immutable");
  }

  const agreement = await findAgreementById(log.agreement_id);
  if (!agreement) {
    throw new Error("Associated agreement not found");
  }

  // Caller must be a party to the agreement
  if (userId !== agreement.landlord_id && userId !== agreement.tenant_id) {
    throw new Error("Unauthorized: Only agreement participants can confirm condition logs");
  }

  // Ensure counterparty confirmation (cannot self-confirm own submission)
  if (userId === log.author_id) {
    throw new Error("Unauthorized: Condition logs must be confirmed by the counterparty");
  }

  const updated = await confirmConditionLog(logId, userId);
  if (!updated) {
    throw new Error("Failed to confirm condition log");
  }

  // Audit log confirmation
  await recordAuditLog({
    userId,
    action: "CONDITION_LOG_CONFIRMED",
    entityType: "condition_log",
    entityId: logId,
    payload: {
      agreementId: log.agreement_id,
      kind: log.kind,
      confirmedBy: userId,
      logHash: log.log_hash,
    },
    ipAddress: auditContext?.ipAddress,
  });

  return updated;
}

/**
 * Verifies the tamper-evident integrity of a condition log by re-hashing all photo evidence.
 *
 * @param logId - Condition log UUID
 * @returns Integrity verification report
 */
export async function verifyConditionLogIntegrity(logId: string): Promise<{
  logId: string;
  isTamperEvident: boolean;
  computedHash: string;
  storedHash: string;
  photoCount: number;
}> {
  const log = await findConditionLogById(logId);
  if (!log) {
    throw new Error(`Condition log with ID '${logId}' not found`);
  }

  const computedHash = hashConditionLogEvidence(
    log.kind,
    log.photos.map((p) => ({
      areaName: p.area_name,
      conditionRating: p.condition_rating,
      sha256Hash: p.sha256_hash,
      url: p.url,
    }))
  );

  const isTamperEvident = computedHash === log.log_hash;

  return {
    logId,
    isTamperEvident,
    computedHash,
    storedHash: log.log_hash,
    photoCount: log.photos.length,
  };
}
