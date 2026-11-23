/**
 * Rent_A_Basa - Move-Out Deposit Settlement & Deductions Domain Types
 * File: src/server/types/types.settlement.ts
 *
 * Description:
 *   Domain interfaces and types for move-out damage claims, itemized
 *   deductions, tenant dispute responses, and final mutual deposit settlements.
 *
 * Rules:
 *   - Hard Rule 1 (No money movement): Records and evidence tool only.
 *   - Hard Rule 6 (Immutability of settled records).
 *   - Money: numeric(12,2) BDT represented as string or number in domain.
 *   - Mathematical balance invariant: deposit_bdt == total_deductions_bdt + refund_to_tenant_bdt.
 *
 * Follows naming convention: foldername.filename.extension
 */

/**
 * Deduction proposal lifecycle status
 */
export type ProposalStatus =
  | "draft"
  | "proposed"
  | "tenant_responded"
  | "revised"
  | "settled";

/**
 * Individual deduction claim item status
 */
export type DeductionItemStatus = "proposed" | "accepted" | "disputed";

/**
 * Tenant response choice for a deduction item
 */
export type TenantItemResponse = "accepted" | "disputed";

/**
 * Final settlement status
 */
export type SettlementStatus = "pending_signatures" | "settled";

/**
 * Represents a row in `deduction_proposals` table
 */
export interface DbDeductionProposal {
  id: string;
  agreement_id: string;
  landlord_id: string;
  tenant_id: string;
  version: number;
  status: ProposalStatus;
  deposit_bdt: string;
  total_deductions_bdt: string;
  refund_to_tenant_bdt: string;
  disputed_amount_bdt: string;
  proposal_hash: string | null;
  landlord_notes: string | null;
  tenant_response_notes: string | null;
  settled_at: Date | null;
  created_at: Date;
  updated_at: Date;
}

/**
 * Represents a row in `deduction_items` table
 */
export interface DbDeductionItem {
  id: string;
  proposal_id: string;
  area_name: string;
  title: string;
  description: string;
  amount_bdt: string;
  evidence_urls: string[];
  status: DeductionItemStatus;
  tenant_response: TenantItemResponse | null;
  tenant_comment: string | null;
  tenant_evidence_urls: string[];
  responded_at: Date | null;
  created_at: Date;
  updated_at: Date;
}

/**
 * Represents a row in `settlements` table
 */
export interface DbSettlement {
  id: string;
  agreement_id: string;
  proposal_id: string;
  deposit_bdt: string;
  retained_by_landlord_bdt: string;
  refund_to_tenant_bdt: string;
  disputed_amount_bdt: string;
  settlement_hash: string;
  landlord_signed_at: Date | null;
  tenant_signed_at: Date | null;
  status: SettlementStatus;
  created_at: Date;
  updated_at: Date;
}

/**
 * Complete proposal with all its itemized deduction claims
 */
export interface DeductionProposalWithItems extends DbDeductionProposal {
  items: DbDeductionItem[];
  landlord_name?: string;
  tenant_name?: string;
}

/**
 * Full settlement details joined with agreement, proposal items, and participants
 */
export interface SettlementWithDetails extends DbSettlement {
  proposal: DeductionProposalWithItems;
  landlord_id: string;
  tenant_id: string;
  landlord_name: string;
  tenant_name: string;
  property_title?: string;
}

/**
 * Canonical payload structure used for deterministic RFC 8785 hashing of settlements
 */
export interface SettlementCanonicalPayload {
  agreementId: string;
  proposalId: string;
  depositBdt: number;
  retainedByLandlordBdt: number;
  refundToTenantBdt: number;
  disputedAmountBdt: number;
  settledItems: Array<{
    itemId: string;
    areaName: string;
    title: string;
    amountBdt: number;
    status: DeductionItemStatus;
  }>;
}
