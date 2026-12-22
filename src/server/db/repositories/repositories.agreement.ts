/**
 * Rent_A_Basa - Digital Tenancy Agreement Database Repository
 * File: src/server/db/repositories/repositories.agreement.ts
 *
 * Description:
 *   Data access layer for digital tenancy agreements.
 *   Provides parameterized PostgreSQL queries for drafting, party confirmations,
 *   cryptographic signature recording, and blockchain anchor status updates.
 *
 * Complies with:
 *   - Hard Rule 6 (Immutability of locked agreements)
 *   - Hard Rule 9 (Honest chain status reporting)
 *
 * Follows naming convention: foldername.filename.extension
 */

import { query, withTransaction } from "../db.client";
import {
  DbAgreement,
  AgreementWithParties,
  AgreementStatus,
  ChainStatus,
} from "../../types/types.agreement";
import { CreateAgreementDraftInput } from "../../validators/validators.agreement";

/**
 * Parameters for inserting a new agreement draft
 */
export interface CreateAgreementParams extends CreateAgreementDraftInput {
  agreementHash: string; // 0x-prefixed 66-character bytes32 hash
}

/**
 * Inserts a new tenancy agreement draft into the `agreements` table.
 *
 * @param params - Agreement draft details and canonical terms hash
 * @returns The newly created DbAgreement row
 */
export async function createAgreement(
  params: CreateAgreementParams
): Promise<DbAgreement> {
  const sql = `
    INSERT INTO agreements (
      property_id, landlord_id, tenant_id, template_type, status,
      monthly_rent_bdt, deposit_bdt, start_date, end_date,
      notice_period_days, rent_due_day, terms_json, agreement_hash,
      chain_status
    ) VALUES (
      $1, $2, $3, $4, 'draft',
      $5, $6, $7, $8,
      $9, $10, $11, $12,
      'not_anchored'
    )
    RETURNING *;
  `;

  const values = [
    params.propertyId || null,
    params.landlordId,
    params.tenantId,
    params.terms.templateType,
    params.terms.monthlyRentBdt,
    params.terms.depositBdt,
    params.terms.startDate,
    params.terms.endDate,
    params.terms.noticePeriodDays,
    params.terms.rentDueDay,
    JSON.stringify(params.terms),
    params.agreementHash,
  ];

  const result = await query<DbAgreement>(sql, values);
  return result.rows[0];
}

/**
 * Retrieves an agreement by its UUID including joined participant information
 * (names, emails, phones, and EVM public wallet addresses).
 *
 * @param id - Agreement UUID
 * @returns AgreementWithParties or null if not found
 */
export async function findAgreementById(
  id: string
): Promise<AgreementWithParties | null> {
  const sql = `
    SELECT 
      a.*,
      l.name as landlord_name,
      l.email as landlord_email,
      l.phone as landlord_phone,
      l.wallet_address as landlord_wallet,
      t.name as tenant_name,
      t.email as tenant_email,
      t.phone as tenant_phone,
      t.wallet_address as tenant_wallet,
      p.title as property_title,
      p.area as property_area,
      p.status as listing_status,
      EXISTS (
        SELECT 1 FROM agreements a2
        WHERE a2.property_id = a.property_id
          AND a2.id <> a.id
          AND a2.status NOT IN ('completed', 'terminated')
          AND (
            a2.status IN ('locked', 'active')
            OR a2.landlord_signed_at IS NOT NULL
            OR a2.tenant_signed_at IS NOT NULL
          )
      ) AS property_signed_by_another
    FROM agreements a
    JOIN users l ON a.landlord_id = l.id
    JOIN users t ON a.tenant_id = t.id
    LEFT JOIN listings p ON a.property_id = p.id
    WHERE a.id = $1
    LIMIT 1;
  `;

  const result = await query<AgreementWithParties>(sql, [id]);
  return result.rows[0] || null;
}

/**
 * Lists all agreements where a given user participates as either landlord or tenant.
 *
 * @param userId - Target user UUID
 * @returns Array of agreements with joined party data
 */
export async function findAgreementsForUser(
  userId: string
): Promise<AgreementWithParties[]> {
  const sql = `
    SELECT 
      a.*,
      l.name as landlord_name,
      l.email as landlord_email,
      l.phone as landlord_phone,
      l.wallet_address as landlord_wallet,
      t.name as tenant_name,
      t.email as tenant_email,
      t.phone as tenant_phone,
      t.wallet_address as tenant_wallet,
      p.title as property_title,
      p.area as property_area,
      p.status as listing_status,
      EXISTS (
        SELECT 1 FROM agreements a2
        WHERE a2.property_id = a.property_id
          AND a2.id <> a.id
          AND a2.status NOT IN ('completed', 'terminated')
          AND (
            a2.status IN ('locked', 'active')
            OR a2.landlord_signed_at IS NOT NULL
            OR a2.tenant_signed_at IS NOT NULL
          )
      ) AS property_signed_by_another
    FROM agreements a
    JOIN users l ON a.landlord_id = l.id
    JOIN users t ON a.tenant_id = t.id
    LEFT JOIN listings p ON a.property_id = p.id
    WHERE a.landlord_id = $1 OR a.tenant_id = $1
    ORDER BY a.created_at DESC;
  `;

  const result = await query<AgreementWithParties>(sql, [userId]);
  return result.rows;
}

/**
 * Updates draft terms and computes a new terms hash.
 * If agreement was in 'pending_confirmation', resets back to 'draft' so parties re-review.
 *
 * @param id - Agreement UUID
 * @param terms - Updated terms object
 * @param newHash - Recalculated RFC 8785 hash
 * @returns Updated DbAgreement or null
 */
export async function updateAgreementTerms(
  id: string,
  terms: any,
  newHash: string
): Promise<DbAgreement | null> {
  const sql = `
    UPDATE agreements
    SET 
      monthly_rent_bdt = $1,
      deposit_bdt = $2,
      start_date = $3,
      end_date = $4,
      notice_period_days = $5,
      rent_due_day = $6,
      terms_json = $7,
      agreement_hash = $8,
      status = 'draft',
      landlord_confirmed_at = NULL,
      tenant_confirmed_at = NULL,
      landlord_signed_at = NULL,
      landlord_signature = NULL,
      tenant_signed_at = NULL,
      tenant_signature = NULL,
      updated_at = NOW()
    WHERE id = $9 AND status IN ('draft', 'pending_confirmation')
    RETURNING *;
  `;

  const values = [
    terms.monthlyRentBdt,
    terms.depositBdt,
    terms.startDate,
    terms.endDate,
    terms.noticePeriodDays,
    terms.rentDueDay,
    JSON.stringify(terms),
    newHash,
    id,
  ];

  const result = await query<DbAgreement>(sql, values);
  return result.rows[0] || null;
}

/**
 * Updates the agreement status (e.g. from draft -> pending_confirmation -> confirmed).
 *
 * @param id - Agreement UUID
 * @param status - Target status
 * @returns Updated DbAgreement or null
 */
export async function updateAgreementStatus(
  id: string,
  status: AgreementStatus,
  allowedFromStatuses?: AgreementStatus[]
): Promise<DbAgreement | null> {
  if (allowedFromStatuses && allowedFromStatuses.length > 0) {
    const sql = `
      UPDATE agreements
      SET status = $1, updated_at = NOW()
      WHERE id = $2 AND status = ANY($3::text[])
      RETURNING *;
    `;
    const result = await query<DbAgreement>(sql, [status, id, allowedFromStatuses]);
    return result.rows[0] || null;
  }

  const sql = `
    UPDATE agreements
    SET status = $1, updated_at = NOW()
    WHERE id = $2
    RETURNING *;
  `;
  const result = await query<DbAgreement>(sql, [status, id]);
  return result.rows[0] || null;
}

/**
 * Records a draft confirmation from landlord or tenant inside an atomic transaction
 * (`SELECT ... FOR UPDATE`). First confirmation advances 'draft' -> 'pending_confirmation';
 * second confirmation advances 'pending_confirmation' -> 'confirmed'.
 */
export async function recordConfirmation(
  id: string,
  role: "landlord" | "tenant"
): Promise<DbAgreement | null> {
  return withTransaction(async (client) => {
    const currentRes = await client.query<DbAgreement>(
      `SELECT * FROM agreements WHERE id = $1 FOR UPDATE`,
      [id]
    );
    const current = currentRes.rows[0];
    if (!current || (current.status !== "draft" && current.status !== "pending_confirmation")) {
      return null;
    }

    if (role === "landlord" && current.landlord_confirmed_at) {
      throw new Error("Landlord confirmation has already been recorded for this agreement");
    }
    if (role === "tenant" && current.tenant_confirmed_at) {
      throw new Error("Tenant confirmation has already been recorded for this agreement");
    }

    const bothConfirmed =
      role === "landlord"
        ? Boolean(current.tenant_confirmed_at)
        : Boolean(current.landlord_confirmed_at);
    const nextStatus: AgreementStatus = bothConfirmed ? "confirmed" : "pending_confirmation";

    const sql =
      role === "landlord"
        ? `
          UPDATE agreements
          SET
            landlord_confirmed_at = NOW(),
            status = $1,
            updated_at = NOW()
          WHERE id = $2
          RETURNING *;
        `
        : `
          UPDATE agreements
          SET
            tenant_confirmed_at = NOW(),
            status = $1,
            updated_at = NOW()
          WHERE id = $2
          RETURNING *;
        `;

    const result = await client.query<DbAgreement>(sql, [nextStatus, id]);
    return result.rows[0] || null;
  });
}

/**
 * Records an online digital cryptographic signature (EIP-712) for either landlord or tenant
 * inside an atomic row-locked transaction (`SELECT ... FOR UPDATE`).
 * Requires status = 'confirmed' (both parties confirmed). When both signatures are recorded,
 * transitions the agreement to 'locked'.
 *
 * @param id - Agreement UUID
 * @param role - Signer role ('landlord' or 'tenant')
 * @param signature - Cryptographic signature string
 * @returns Updated DbAgreement
 */
export async function recordSignature(
  id: string,
  role: "landlord" | "tenant",
  signature: string
): Promise<DbAgreement | null> {
  return withTransaction(async (client) => {
    const currentRes = await client.query<DbAgreement>(
      `SELECT * FROM agreements WHERE id = $1 FOR UPDATE`,
      [id]
    );
    const current = currentRes.rows[0];
    if (!current || current.status !== "confirmed") {
      return null;
    }

    if (role === "landlord" && current.landlord_signed_at) {
      throw new Error("Landlord signature has already been recorded for this agreement");
    }
    if (role === "tenant" && current.tenant_signed_at) {
      throw new Error("Tenant signature has already been recorded for this agreement");
    }

    const bothSigned =
      role === "landlord" ? Boolean(current.tenant_signed_at) : Boolean(current.landlord_signed_at);
    const nextStatus = bothSigned ? "locked" : current.status;

    const sql =
      role === "landlord"
        ? `
          UPDATE agreements
          SET
            landlord_signed_at = NOW(),
            landlord_signature = $1,
            status = $2,
            updated_at = NOW()
          WHERE id = $3
          RETURNING *;
        `
        : `
          UPDATE agreements
          SET
            tenant_signed_at = NOW(),
            tenant_signature = $1,
            status = $2,
            updated_at = NOW()
          WHERE id = $3
          RETURNING *;
        `;

    const result = await client.query<DbAgreement>(sql, [signature, nextStatus, id]);
    return result.rows[0] || null;
  });
}

/**
 * Updates the blockchain anchoring status and transaction hash.
 *
 * @param id - Agreement UUID
 * @param chainStatus - 'not_anchored', 'pending_confirmation', 'verified', 'mismatch', 'chain_unavailable'
 * @param txHash - Optional transaction hash
 * @param contractAddress - Optional contract address
 * @returns Updated DbAgreement
 */
export async function updateAgreementChainStatus(
  id: string,
  chainStatus: ChainStatus,
  txHash?: string | null,
  contractAddress?: string | null
): Promise<DbAgreement | null> {
  const sql = `
    UPDATE agreements
    SET 
      chain_status = $1,
      chain_tx_hash = COALESCE($2, chain_tx_hash),
      contract_address = COALESCE($3, contract_address),
      updated_at = NOW()
    WHERE id = $4
    RETURNING *;
  `;
  const result = await query<DbAgreement>(sql, [
    chainStatus,
    txHash || null,
    contractAddress || null,
    id,
  ]);
  return result.rows[0] || null;
}

/**
 * Checks whether a tenant already has an active, locked, or tenant-signed
 * agreement on another property that has not yet completed move-out settlement.
 */
export async function findActiveOrSignedTenancyForTenant(
  tenantId: string,
  excludeAgreementId?: string
): Promise<{ id: string; property_id: string | null; status: string } | null> {
  const sql = `
    SELECT id, property_id, status
    FROM agreements
    WHERE tenant_id = $1
      AND ($2::uuid IS NULL OR id <> $2::uuid)
      AND (
        status IN ('locked', 'active')
        OR (
          tenant_signed_at IS NOT NULL
          AND status NOT IN ('completed', 'terminated')
        )
      )
    LIMIT 1;
  `;
  const result = await query<{
    id: string;
    property_id: string | null;
    status: string;
  }>(sql, [tenantId, excludeAgreementId || null]);
  return result.rows[0] || null;
}
