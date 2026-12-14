/**
 * Rent_A_Basa - Move-Out Settlement & Deductions Database Repository
 * File: src/server/db/repositories/repositories.settlement.ts
 *
 * Description:
 *   Data access layer for move-out deductions, versioned proposals,
 *   tenant dispute responses, and final mutual deposit settlements.
 *   Uses atomic transactions to ensure data integrity across multi-item proposals.
 *
 * Complies with:
 *   - Hard Rule 1 (No money movement: records and settlement accounting only)
 *   - Hard Rule 6 (Immutability of settled records)
 *   - Money: numeric(12,2) BDT
 *
 * Follows naming convention: foldername.filename.extension
 */

import { query, withTransaction } from "../db.client";
import {
  DbDeductionProposal,
  DbDeductionItem,
  DbSettlement,
  DeductionProposalWithItems,
  SettlementWithDetails,
} from "../../types/types.settlement";
import {
  CreateDeductionProposalInput,
  RespondDeductionProposalInput,
} from "../../validators/validators.settlement";

/**
 * Creates a new deduction proposal with itemized claims in an atomic transaction.
 *
 * @param agreementId - Target agreement UUID
 * @param landlordId - Landlord user UUID
 * @param tenantId - Tenant user UUID
 * @param depositBdt - Tenancy security deposit in BDT
 * @param input - Proposal notes and itemized damage claims
 * @param proposalHash - 0x-prefixed canonical RFC 8785 hash
 * @returns DeductionProposalWithItems
 */
export async function createDeductionProposal(
  agreementId: string,
  landlordId: string,
  tenantId: string,
  depositBdt: number,
  input: CreateDeductionProposalInput,
  proposalHash: string
): Promise<DeductionProposalWithItems> {
  return withTransaction(async (client) => {
    // 1. Calculate sum of deduction items in integer Paisa
    const depositPaisa = Math.round(Number(depositBdt) * 100);
    const totalDeductionsPaisa = input.items.reduce(
      (sum, item) => sum + Math.round(Number(item.amountBdt) * 100),
      0
    );
    const refundPaisa = Math.max(0, depositPaisa - totalDeductionsPaisa);
    const totalDeductions = totalDeductionsPaisa / 100;
    const refundToTenant = refundPaisa / 100;

    // 2. Fetch latest version number for this agreement
    const versionRes = await client.query<{ max_ver: number | null }>(
      `SELECT MAX(version) as max_ver FROM deduction_proposals WHERE agreement_id = $1`,
      [agreementId]
    );
    const nextVersion = (versionRes.rows[0]?.max_ver || 0) + 1;

    // 3. Insert proposal header
    const proposalSql = `
      INSERT INTO deduction_proposals (
        agreement_id, landlord_id, tenant_id, version, status,
        deposit_bdt, total_deductions_bdt, refund_to_tenant_bdt,
        disputed_amount_bdt, proposal_hash, landlord_notes
      ) VALUES (
        $1, $2, $3, $4, 'proposed',
        $5, $6, $7,
        0.00, $8, $9
      )
      RETURNING *;
    `;

    const proposalValues = [
      agreementId,
      landlordId,
      tenantId,
      nextVersion,
      depositBdt.toFixed(2),
      totalDeductions.toFixed(2),
      refundToTenant.toFixed(2),
      proposalHash,
      input.landlordNotes || null,
    ];

    const proposalResult = await client.query<DbDeductionProposal>(
      proposalSql,
      proposalValues
    );
    const createdProposal = proposalResult.rows[0];

    // 4. Insert each deduction item
    const createdItems: DbDeductionItem[] = [];
    for (const item of input.items) {
      const itemSql = `
        INSERT INTO deduction_items (
          proposal_id, area_name, title, description,
          amount_bdt, evidence_urls, status
        ) VALUES (
          $1, $2, $3, $4,
          $5, $6, 'proposed'
        )
        RETURNING *;
      `;

      const itemValues = [
        createdProposal.id,
        item.areaName,
        item.title,
        item.description,
        item.amountBdt.toFixed(2),
        item.evidenceUrls,
      ];

      const itemResult = await client.query<DbDeductionItem>(itemSql, itemValues);
      createdItems.push(itemResult.rows[0]);
    }

    return {
      ...createdProposal,
      items: createdItems,
    };
  });
}

/**
 * Retrieves a deduction proposal by ID including all itemized claims.
 *
 * @param proposalId - Proposal UUID
 * @returns DeductionProposalWithItems or null if not found
 */
export async function findProposalById(
  proposalId: string
): Promise<DeductionProposalWithItems | null> {
  const proposalSql = `
    SELECT 
      p.*,
      l.name as landlord_name,
      t.name as tenant_name
    FROM deduction_proposals p
    JOIN users l ON p.landlord_id = l.id
    JOIN users t ON p.tenant_id = t.id
    WHERE p.id = $1
    LIMIT 1;
  `;

  const proposalResult = await query<
    DbDeductionProposal & { landlord_name: string; tenant_name: string }
  >(proposalSql, [proposalId]);

  if (proposalResult.rows.length === 0) {
    return null;
  }

  const proposal = proposalResult.rows[0];

  const itemsSql = `
    SELECT *
    FROM deduction_items
    WHERE proposal_id = $1
    ORDER BY created_at ASC;
  `;

  const itemsResult = await query<DbDeductionItem>(itemsSql, [proposalId]);

  return {
    ...proposal,
    items: itemsResult.rows,
  };
}

/**
 * Finds the latest active or settled deduction proposal for an agreement.
 *
 * @param agreementId - Agreement UUID
 * @returns DeductionProposalWithItems or null if not found
 */
export async function findLatestProposalForAgreement(
  agreementId: string
): Promise<DeductionProposalWithItems | null> {
  const proposalSql = `
    SELECT 
      p.*,
      l.name as landlord_name,
      t.name as tenant_name
    FROM deduction_proposals p
    JOIN users l ON p.landlord_id = l.id
    JOIN users t ON p.tenant_id = t.id
    WHERE p.agreement_id = $1
    ORDER BY p.version DESC
    LIMIT 1;
  `;

  const proposalResult = await query<
    DbDeductionProposal & { landlord_name: string; tenant_name: string }
  >(proposalSql, [agreementId]);

  if (proposalResult.rows.length === 0) {
    return null;
  }

  const proposal = proposalResult.rows[0];

  const itemsSql = `
    SELECT *
    FROM deduction_items
    WHERE proposal_id = $1
    ORDER BY created_at ASC;
  `;

  const itemsResult = await query<DbDeductionItem>(itemsSql, [proposal.id]);

  return {
    ...proposal,
    items: itemsResult.rows,
  };
}

/**
 * Records tenant responses to deduction claims inside an atomic transaction.
 *
 * @param proposalId - Proposal UUID
 * @param input - Tenant responses and overall notes
 * @returns Updated DeductionProposalWithItems
 */
export async function recordTenantResponses(
  proposalId: string,
  input: RespondDeductionProposalInput
): Promise<DeductionProposalWithItems> {
  return withTransaction(async (client) => {
    // 0. Lock proposal and verify settlement is not already signed/settled
    const proposalLockRes = await client.query<DbDeductionProposal>(
      `SELECT * FROM deduction_proposals WHERE id = $1 FOR UPDATE`,
      [proposalId]
    );
    const currentProposal = proposalLockRes.rows[0];
    if (!currentProposal) {
      throw new Error(`Deduction proposal with ID '${proposalId}' not found`);
    }
    if (currentProposal.status === "settled") {
      throw new Error("Cannot respond to an already settled deduction proposal");
    }

    const settlementRes = await client.query<DbSettlement>(
      `SELECT * FROM settlements WHERE agreement_id = $1 FOR UPDATE`,
      [currentProposal.agreement_id]
    );
    const existingSettlement = settlementRes.rows[0];
    if (existingSettlement) {
      if (
        existingSettlement.status === "settled" ||
        existingSettlement.landlord_signed_at ||
        existingSettlement.tenant_signed_at
      ) {
        throw new Error(
          "Cannot modify deduction responses after a settlement statement has been signed or finalized"
        );
      }
      // Remove stale unsigned draft settlement so parties regenerate from updated responses
      await client.query(`DELETE FROM settlements WHERE id = $1`, [existingSettlement.id]);
    }

    // 1. Update each item with tenant response
    for (const res of input.responses) {
      const updateItemSql = `
        UPDATE deduction_items
        SET 
          status = $1,
          tenant_response = $2,
          tenant_comment = $3,
          tenant_evidence_urls = $4,
          responded_at = NOW(),
          updated_at = NOW()
        WHERE id = $5 AND proposal_id = $6;
      `;

      await client.query(updateItemSql, [
        res.response,
        res.response,
        res.comment || null,
        res.evidenceUrls || [],
        res.itemId,
        proposalId,
      ]);
    }

    // 2. Fetch all items to recalculate totals in integer Paisa
    const itemsRes = await client.query<DbDeductionItem>(
      `SELECT * FROM deduction_items WHERE proposal_id = $1 ORDER BY created_at ASC`,
      [proposalId]
    );
    const items = itemsRes.rows;

    let disputedPaisa = 0;

    for (const itm of items) {
      const amtPaisa = Math.round(Number(itm.amount_bdt) * 100);
      if (itm.status === "disputed") {
        disputedPaisa += amtPaisa;
      }
    }

    // 3. Update proposal status and disputed totals
    const updateProposalSql = `
      UPDATE deduction_proposals
      SET 
        status = 'tenant_responded',
        disputed_amount_bdt = $1,
        tenant_response_notes = $2,
        updated_at = NOW()
      WHERE id = $3
      RETURNING *;
    `;

    const propRes = await client.query<DbDeductionProposal>(updateProposalSql, [
      (disputedPaisa / 100).toFixed(2),
      input.tenantResponseNotes || null,
      proposalId,
    ]);

    return {
      ...propRes.rows[0],
      items,
    };
  });
}

/**
 * Creates or updates the final settlement statement for an agreement.
 *
 * @param agreementId - Agreement UUID
 * @param proposalId - Related proposal UUID
 * @param settlementHash - Canonical settlement hash
 * @param amounts - Final balance numbers (deposit, retained, refund, disputed)
 * @returns DbSettlement
 */
export async function createOrUpdateSettlement(
  agreementId: string,
  proposalId: string,
  settlementHash: string,
  amounts: {
    depositBdt: number;
    retainedBdt: number;
    refundBdt: number;
    disputedBdt: number;
  }
): Promise<DbSettlement> {
  const sql = `
    INSERT INTO settlements (
      agreement_id, proposal_id, deposit_bdt,
      retained_by_landlord_bdt, refund_to_tenant_bdt, disputed_amount_bdt,
      settlement_hash, status
    ) VALUES (
      $1, $2, $3,
      $4, $5, $6,
      $7, 'pending_signatures'
    )
    ON CONFLICT (agreement_id) DO UPDATE
    SET
      proposal_id = EXCLUDED.proposal_id,
      retained_by_landlord_bdt = EXCLUDED.retained_by_landlord_bdt,
      refund_to_tenant_bdt = EXCLUDED.refund_to_tenant_bdt,
      disputed_amount_bdt = EXCLUDED.disputed_amount_bdt,
      settlement_hash = EXCLUDED.settlement_hash,
      landlord_signed_at = NULL,
      tenant_signed_at = NULL,
      status = 'pending_signatures',
      updated_at = NOW()
    WHERE settlements.status <> 'settled'
    RETURNING *;
  `;

  const values = [
    agreementId,
    proposalId,
    amounts.depositBdt.toFixed(2),
    amounts.retainedBdt.toFixed(2),
    amounts.refundBdt.toFixed(2),
    amounts.disputedBdt.toFixed(2),
    settlementHash,
  ];

  const result = await query<DbSettlement>(sql, values);
  if (!result.rows[0]) {
    throw new Error("Settlement statement is already finalized and cannot be modified");
  }
  return result.rows[0];
}

/**
 * Records a participant signature on the final settlement.
 * If both landlord and tenant signatures are present, transitions
 * settlement and proposal to 'settled' and marks agreement as 'completed'.
 *
 * @param settlementId - Settlement UUID
 * @param role - 'landlord' or 'tenant'
 * @returns Updated DbSettlement
 */
export async function recordSettlementSignature(
  settlementId: string,
  role: "landlord" | "tenant"
): Promise<DbSettlement> {
  return withTransaction(async (client) => {
    // 1. Fetch current settlement
    const currentRes = await client.query<DbSettlement>(
      `SELECT * FROM settlements WHERE id = $1 FOR UPDATE`,
      [settlementId]
    );

    if (currentRes.rows.length === 0) {
      throw new Error(`Settlement with ID '${settlementId}' not found`);
    }

    const current = currentRes.rows[0];
    if (current.status === "settled") {
      throw new Error("Settlement is already finalized and signed by both parties");
    }

    const now = new Date();
    const isLandlord = role === "landlord";
    const newLandlordSignedAt = isLandlord ? now : current.landlord_signed_at;
    const newTenantSignedAt = !isLandlord ? now : current.tenant_signed_at;

    const bothSigned = Boolean(newLandlordSignedAt && newTenantSignedAt);
    const newStatus = bothSigned ? "settled" : "pending_signatures";

    // 2. Update settlement row
    const updateSql = `
      UPDATE settlements
      SET 
        landlord_signed_at = $1,
        tenant_signed_at = $2,
        status = $3,
        updated_at = NOW()
      WHERE id = $4
      RETURNING *;
    `;

    const updateRes = await client.query<DbSettlement>(updateSql, [
      newLandlordSignedAt,
      newTenantSignedAt,
      newStatus,
      settlementId,
    ]);

    const updatedSettlement = updateRes.rows[0];

    // 3. If both parties signed, finalize proposal, complete agreement, re-open listing, and remove tenant from community
    if (bothSigned) {
      await client.query(
        `UPDATE deduction_proposals SET status = 'settled', settled_at = NOW(), updated_at = NOW() WHERE id = $1`,
        [updatedSettlement.proposal_id]
      );

      await client.query(
        `UPDATE agreements SET status = 'completed', updated_at = NOW() WHERE id = $1`,
        [updatedSettlement.agreement_id]
      );

      await client.query(
        `
        UPDATE listings l
        SET status = 'active', updated_at = NOW()
        FROM agreements a
        WHERE a.id = $1
          AND l.id = a.property_id
          AND l.status = 'rented';
        `,
        [updatedSettlement.agreement_id]
      );

      await client.query(
        `
        DELETE FROM community_members cm
        USING agreements a, communities c
        WHERE a.id = $1
          AND c.listing_id = a.property_id
          AND cm.community_id = c.id
          AND cm.user_id = a.tenant_id
          AND cm.role = 'member'
          AND NOT EXISTS (
            SELECT 1 FROM agreements a2
            WHERE a2.property_id = a.property_id
              AND a2.tenant_id = a.tenant_id
              AND a2.status IN ('locked', 'active')
          );
        `,
        [updatedSettlement.agreement_id]
      );
    }

    return updatedSettlement;
  });
}

/**
 * Retrieves a settlement by agreement ID including proposal items and party details.
 *
 * @param agreementId - Agreement UUID
 * @returns SettlementWithDetails or null if not found
 */
export async function findSettlementByAgreementId(
  agreementId: string
): Promise<SettlementWithDetails | null> {
  const sql = `
    SELECT 
      s.*,
      l.name as landlord_name,
      t.name as tenant_name,
      l.id as landlord_id,
      t.id as tenant_id,
      p.title as property_title
    FROM settlements s
    JOIN agreements a ON s.agreement_id = a.id
    JOIN users l ON a.landlord_id = l.id
    JOIN users t ON a.tenant_id = t.id
    LEFT JOIN listings p ON a.property_id = p.id
    WHERE s.agreement_id = $1
    LIMIT 1;
  `;

  const result = await query<
    DbSettlement & {
      landlord_id: string;
      tenant_id: string;
      landlord_name: string;
      tenant_name: string;
      property_title: string;
    }
  >(sql, [agreementId]);

  if (result.rows.length === 0) {
    return null;
  }

  const settlement = result.rows[0];
  const proposal = await findProposalById(settlement.proposal_id);

  if (!proposal) {
    throw new Error(`Associated proposal '${settlement.proposal_id}' not found`);
  }

  return {
    ...settlement,
    proposal,
  };
}

/**
 * Retrieves a settlement by its primary key UUID.
 *
 * @param settlementId - Settlement UUID
 * @returns SettlementWithDetails or null if not found
 */
export async function findSettlementById(
  settlementId: string
): Promise<SettlementWithDetails | null> {
  const sql = `
    SELECT 
      s.*,
      l.name as landlord_name,
      t.name as tenant_name,
      l.id as landlord_id,
      t.id as tenant_id,
      p.title as property_title
    FROM settlements s
    JOIN agreements a ON s.agreement_id = a.id
    JOIN users l ON a.landlord_id = l.id
    JOIN users t ON a.tenant_id = t.id
    LEFT JOIN listings p ON a.property_id = p.id
    WHERE s.id = $1
    LIMIT 1;
  `;

  const result = await query<
    DbSettlement & {
      landlord_id: string;
      tenant_id: string;
      landlord_name: string;
      tenant_name: string;
      property_title: string;
    }
  >(sql, [settlementId]);

  if (result.rows.length === 0) {
    return null;
  }

  const settlement = result.rows[0];
  const proposal = await findProposalById(settlement.proposal_id);

  if (!proposal) {
    throw new Error(`Associated proposal '${settlement.proposal_id}' not found`);
  }

  return {
    ...settlement,
    proposal,
  };
}
