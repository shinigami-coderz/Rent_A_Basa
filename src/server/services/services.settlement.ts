/**
 * Rent_A_Basa - Move-Out Deposit Settlement Domain Services
 * File: src/server/services/services.settlement.ts
 *
 * Description:
 *   Domain service coordinating move-out deduction proposals, tenant dispute
 *   negotiations, canonical RFC 8785 hash computation, and mutual settlement signing.
 *
 * Rules:
 *   - Hard Rule 1 (No money movement): Records and evidence tool only.
 *   - Hard Rule 6 (Immutability): Settled records have no update path.
 *   - Hard Rule 9 (Honest verification): Integrity verification returns true/false with diffs.
 *   - Mathematical invariant: deposit_bdt == retained_by_landlord_bdt + refund_to_tenant_bdt.
 *
 * Follows naming convention: foldername.filename.extension
 */

import crypto from "crypto";
import {
  createDeductionProposal,
  findProposalById,
  findLatestProposalForAgreement,
  recordTenantResponses,
  createOrUpdateSettlement,
  recordSettlementSignature,
  findSettlementByAgreementId,
  findSettlementById,
} from "../db/repositories/repositories.settlement";
import { findAgreementById } from "../db/repositories/repositories.agreement";
import { recordAuditLog } from "../db/repositories/repositories.user";
import { canonicalizeJson } from "../lib/lib.canonical-json";
import {
  CreateDeductionProposalInput,
  createDeductionProposalSchema,
  RespondDeductionProposalInput,
  respondDeductionProposalSchema,
} from "../validators/validators.settlement";
import {
  DeductionProposalWithItems,
  DbSettlement,
  SettlementWithDetails,
  SettlementCanonicalPayload,
} from "../../server/types/types.settlement";

/**
 * Computes deterministic RFC 8785 canonical hash of a settlement statement.
 * Produces an EVM-compatible 0x-prefixed 66-character bytes32 hex string.
 *
 * @param payload - Structured settlement parameters and items
 * @returns { canonicalJson: string, bytes32Hash: string }
 */
export function hashSettlementStatement(payload: SettlementCanonicalPayload): {
  canonicalJson: string;
  bytes32Hash: string;
} {
  const canonicalJson = canonicalizeJson(payload);
  const sha256 = crypto
    .createHash("sha256")
    .update(canonicalJson, "utf8")
    .digest("hex");

  return {
    canonicalJson,
    bytes32Hash: `0x${sha256}`,
  };
}

/**
 * Landlord initiates a move-out deduction proposal with itemized claims.
 *
 * @param userId - Caller UUID (must be landlord)
 * @param agreementId - Agreement UUID
 * @param input - Proposal parameters and damage claims
 * @param auditContext - IP and user agent for audit logging
 * @returns DeductionProposalWithItems
 */
export async function proposeDeductions(
  userId: string,
  agreementId: string,
  input: CreateDeductionProposalInput,
  auditContext?: { ipAddress?: string; userAgent?: string }
): Promise<DeductionProposalWithItems> {
  const validated = createDeductionProposalSchema.parse(input);

  const agreement = await findAgreementById(agreementId);
  if (!agreement) {
    throw new Error(`Agreement with ID '${agreementId}' not found`);
  }

  if (userId !== agreement.landlord_id) {
    throw new Error("Unauthorized: Only the landlord can propose move-out deductions");
  }

  if (agreement.status !== "locked") {
    throw new Error(
      `Cannot propose deductions on agreement with status: ${agreement.status}`
    );
  }

  const existingSettlement = await findSettlementByAgreementId(agreementId);
  if (existingSettlement?.status === "settled") {
    throw new Error("Cannot propose deductions after deposit settlement is finalized");
  }

  const depositBdt = agreement.terms_json.depositBdt;
  const depositPaisa = Math.round(Number(depositBdt) * 100);
  const totalProposedPaisa = validated.items.reduce(
    (sum, item) => sum + Math.round(Number(item.amountBdt) * 100),
    0
  );
  const totalProposed = totalProposedPaisa / 100;

  if (totalProposedPaisa > depositPaisa) {
    throw new Error(
      `Total deduction claim (BDT ${totalProposed}) cannot exceed the security deposit (BDT ${depositBdt})`
    );
  }

  // Compute canonical proposal hash
  const canonicalPayload = {
    agreementId,
    depositBdt,
    totalProposedBdt: totalProposed,
    items: validated.items.map((i) => ({
      areaName: i.areaName,
      title: i.title,
      amountBdt: i.amountBdt,
      evidenceCount: i.evidenceUrls.length,
    })),
  };
  const proposalHash = `0x${crypto
    .createHash("sha256")
    .update(canonicalizeJson(canonicalPayload), "utf8")
    .digest("hex")}`;

  const proposal = await createDeductionProposal(
    agreementId,
    agreement.landlord_id,
    agreement.tenant_id,
    depositBdt,
    validated,
    proposalHash
  );

  // Record audit log
  await recordAuditLog({
    userId,
    action: "DEDUCTION_PROPOSED",
    entityType: "deduction_proposal",
    entityId: proposal.id,
    payload: {
      agreementId,
      totalProposedBdt: totalProposed,
      depositBdt,
      itemCount: validated.items.length,
    },
    ipAddress: auditContext?.ipAddress,
  });

  return proposal;
}

/**
 * Tenant responds to landlord's deduction claims (accept or dispute each claim).
 *
 * @param userId - Caller UUID (must be tenant)
 * @param proposalId - Proposal UUID
 * @param input - Tenant responses per item
 * @param auditContext - IP for audit logging
 * @returns Updated DeductionProposalWithItems
 */
export async function respondToDeductions(
  userId: string,
  proposalId: string,
  input: RespondDeductionProposalInput,
  auditContext?: { ipAddress?: string }
): Promise<DeductionProposalWithItems> {
  const validated = respondDeductionProposalSchema.parse(input);

  const proposal = await findProposalById(proposalId);
  if (!proposal) {
    throw new Error(`Deduction proposal with ID '${proposalId}' not found`);
  }

  if (userId !== proposal.tenant_id) {
    throw new Error("Unauthorized: Only the tenant can respond to deduction claims");
  }

  if (proposal.status === "settled") {
    throw new Error("Cannot respond to an already settled deduction proposal");
  }

  const existingSettlement = await findSettlementByAgreementId(proposal.agreement_id);
  if (
    existingSettlement &&
    (existingSettlement.status === "settled" ||
      existingSettlement.landlord_signed_at ||
      existingSettlement.tenant_signed_at)
  ) {
    throw new Error(
      "Cannot modify deduction responses after a settlement statement has been signed or finalized"
    );
  }

  // Verify all responded items belong to this proposal
  const existingItemIds = new Set(proposal.items.map((i) => i.id));
  for (const resp of validated.responses) {
    if (!existingItemIds.has(resp.itemId)) {
      throw new Error(`Deduction item with ID '${resp.itemId}' does not belong to this proposal`);
    }
  }

  const updated = await recordTenantResponses(proposalId, validated);

  // Record audit log
  await recordAuditLog({
    userId,
    action: "DEDUCTIONS_RESPONDED",
    entityType: "deduction_proposal",
    entityId: proposalId,
    payload: {
      agreementId: proposal.agreement_id,
      responseCount: validated.responses.length,
      disputedAmountBdt: updated.disputed_amount_bdt,
    },
    ipAddress: auditContext?.ipAddress,
  });

  return updated;
}

/**
 * Generates the final settlement statement balance and computes its tamper-evident hash.
 * Either party can generate the statement once responses are submitted.
 *
 * @param userId - Caller UUID (must be landlord or tenant)
 * @param agreementId - Agreement UUID
 * @param auditContext - IP for audit logging
 * @returns DbSettlement
 */
export async function generateSettlementStatement(
  userId: string,
  agreementId: string,
  auditContext?: { ipAddress?: string }
): Promise<DbSettlement> {
  const agreement = await findAgreementById(agreementId);
  if (!agreement) {
    throw new Error(`Agreement with ID '${agreementId}' not found`);
  }

  if (userId !== agreement.landlord_id && userId !== agreement.tenant_id) {
    throw new Error("Unauthorized: Only agreement participants can generate settlement statements");
  }

  let proposal = await findLatestProposalForAgreement(agreementId);
  if (!proposal) {
    if (agreement.status !== "locked") {
      throw new Error(
        `Cannot generate settlement on agreement with status: ${agreement.status}`
      );
    }

    const depositBdt = Number(agreement.terms_json.depositBdt || 0);
    const cleanPayload = {
      agreementId,
      depositBdt,
      totalProposedBdt: 0,
      items: [],
    };
    const cleanHash = `0x${crypto
      .createHash("sha256")
      .update(canonicalizeJson(cleanPayload), "utf8")
      .digest("hex")}`;

    proposal = await createDeductionProposal(
      agreementId,
      agreement.landlord_id,
      agreement.tenant_id,
      depositBdt,
      {
        landlordNotes:
          "Clean move-out — full security deposit refund (no deductions claimed).",
        items: [],
      },
      cleanHash
    );
  }

  const existingSettlement = await findSettlementByAgreementId(agreementId);
  if (existingSettlement?.status === "settled") {
    throw new Error("Cannot regenerate settlement after deposit settlement is finalized");
  }

  const depositPaisa = Math.round(parseFloat(proposal.deposit_bdt) * 100);
  const depositBdt = depositPaisa / 100;

  // Calculate retained and disputed amounts in integer Paisa to prevent float drift
  let retainedPaisa = 0;
  let disputedPaisa = 0;

  for (const item of proposal.items) {
    const amtPaisa = Math.round(parseFloat(item.amount_bdt) * 100);
    if (item.status === "accepted") {
      retainedPaisa += amtPaisa;
    } else if (item.status === "disputed") {
      disputedPaisa += amtPaisa;
    }
  }

  const refundPaisa = depositPaisa - retainedPaisa;
  const retainedBdt = retainedPaisa / 100;
  const disputedBdt = disputedPaisa / 100;
  const refundBdt = refundPaisa / 100;

  // Enforce mathematical balance invariant: deposit == retained + refund and non-negative refund
  if (refundPaisa < 0 || depositPaisa !== retainedPaisa + refundPaisa) {
    throw new Error(
      `Mathematical balance invariant violated: Deposit (${depositBdt}) != Retained (${retainedBdt}) + Refund (${refundBdt})`
    );
  }

  // Prepares canonical payload
  const canonicalPayload: SettlementCanonicalPayload = {
    agreementId,
    proposalId: proposal.id,
    depositBdt,
    retainedByLandlordBdt: retainedBdt,
    refundToTenantBdt: refundBdt,
    disputedAmountBdt: disputedBdt,
    settledItems: proposal.items.map((i) => ({
      itemId: i.id,
      areaName: i.area_name,
      title: i.title,
      amountBdt: parseFloat(i.amount_bdt),
      status: i.status,
    })),
  };

  const { bytes32Hash } = hashSettlementStatement(canonicalPayload);

  const settlement = await createOrUpdateSettlement(
    agreementId,
    proposal.id,
    bytes32Hash,
    {
      depositBdt,
      retainedBdt,
      refundBdt,
      disputedBdt,
    }
  );

  // Record audit log
  await recordAuditLog({
    userId,
    action: "SETTLEMENT_STATEMENT_GENERATED",
    entityType: "settlement",
    entityId: settlement.id,
    payload: {
      agreementId,
      depositBdt,
      retainedBdt,
      refundBdt,
      disputedBdt,
      settlementHash: bytes32Hash,
    },
    ipAddress: auditContext?.ipAddress,
  });

  return settlement;
}

/**
 * Signs the final settlement statement. When both landlord and tenant sign,
 * the agreement is marked as completed and the settlement is locked.
 *
 * @param userId - Caller UUID (must be landlord or tenant)
 * @param settlementId - Settlement UUID
 * @param auditContext - IP for audit logging
 * @returns Updated DbSettlement
 */
export async function signSettlementStatement(
  userId: string,
  settlementId: string,
  auditContext?: { ipAddress?: string }
): Promise<DbSettlement> {
  const settlement = await findSettlementById(settlementId);
  if (!settlement) {
    throw new Error(`Settlement record with ID '${settlementId}' not found`);
  }

  const isLandlord = userId === settlement.landlord_id;
  const isTenant = userId === settlement.tenant_id;

  if (!isLandlord && !isTenant) {
    throw new Error("Unauthorized: Only agreement participants can sign the settlement");
  }

  const role = isLandlord ? "landlord" : "tenant";
  const updated = await recordSettlementSignature(settlementId, role);

  // Record audit log
  await recordAuditLog({
    userId,
    action: updated.status === "settled" ? "SETTLEMENT_FINALIZED" : "SETTLEMENT_SIGNED",
    entityType: "settlement",
    entityId: settlementId,
    payload: {
      role,
      status: updated.status,
      agreementId: settlement.agreement_id,
    },
    ipAddress: auditContext?.ipAddress,
  });

  return updated;
}

/**
 * Cryptographically re-verifies the tamper-evident integrity of a settlement statement.
 * (Hard Rule 9: Honest verification).
 *
 * @param settlementId - Settlement UUID
 * @returns Verification result
 */
export async function verifySettlementIntegrity(settlementId: string): Promise<{
  isValid: boolean;
  status: "verified" | "mismatch";
  storedHash: string;
  computedHash: string;
  settlement: SettlementWithDetails;
}> {
  const settlement = await findSettlementById(settlementId);
  if (!settlement) {
    throw new Error(`Settlement record with ID '${settlementId}' not found`);
  }

  const canonicalPayload: SettlementCanonicalPayload = {
    agreementId: settlement.agreement_id,
    proposalId: settlement.proposal_id,
    depositBdt: Math.round(Number(settlement.deposit_bdt) * 100) / 100,
    retainedByLandlordBdt: Math.round(Number(settlement.retained_by_landlord_bdt) * 100) / 100,
    refundToTenantBdt: Math.round(Number(settlement.refund_to_tenant_bdt) * 100) / 100,
    disputedAmountBdt: Math.round(Number(settlement.disputed_amount_bdt) * 100) / 100,
    settledItems: settlement.proposal.items.map((i) => ({
      itemId: i.id,
      areaName: i.area_name,
      title: i.title,
      amountBdt: Math.round(Number(i.amount_bdt) * 100) / 100,
      status: i.status,
    })),
  };

  const { bytes32Hash } = hashSettlementStatement(canonicalPayload);
  const isValid = bytes32Hash.toLowerCase() === settlement.settlement_hash.toLowerCase();

  return {
    isValid,
    status: isValid ? "verified" : "mismatch",
    storedHash: settlement.settlement_hash,
    computedHash: bytes32Hash,
    settlement,
  };
}

/**
 * Retrieves the full settlement details for an agreement.
 * Enforces participant authorization.
 *
 * @param userId - Caller UUID
 * @param agreementId - Agreement UUID
 * @returns SettlementWithDetails or null
 */
export async function getSettlementForAgreement(
  userId: string,
  agreementId: string
): Promise<SettlementWithDetails | null> {
  const agreement = await findAgreementById(agreementId);
  if (!agreement) {
    throw new Error(`Agreement with ID '${agreementId}' not found`);
  }

  if (userId !== agreement.landlord_id && userId !== agreement.tenant_id) {
    throw new Error("Unauthorized: Only agreement participants can view settlements");
  }

  return findSettlementByAgreementId(agreementId);
}

/**
 * Retrieves the latest deduction proposal for an agreement.
 * Enforces participant authorization.
 *
 * @param userId - Caller UUID
 * @param agreementId - Agreement UUID
 * @returns DeductionProposalWithItems or null
 */
export async function getProposalForAgreement(
  userId: string,
  agreementId: string
): Promise<DeductionProposalWithItems | null> {
  const agreement = await findAgreementById(agreementId);
  if (!agreement) {
    throw new Error(`Agreement with ID '${agreementId}' not found`);
  }

  if (userId !== agreement.landlord_id && userId !== agreement.tenant_id) {
    throw new Error("Unauthorized: Only agreement participants can view deduction proposals");
  }

  return findLatestProposalForAgreement(agreementId);
}
