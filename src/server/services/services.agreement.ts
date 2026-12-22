/**
 * Rent_A_Basa - Agreement Domain Services & Signing Workflow
 * File: src/server/services/services.agreement.ts
 *
 * Description:
 *   Domain service managing the complete lifecycle of digital tenancy agreements:
 *     1. Drafting & RFC 8785 canonical hash computation (Zero AI - 100% digital).
 *     2. Mutual review & terms revision.
 *     3. Cryptographic digital signatures (EIP-712 structured data).
 *     4. Contract locking (Hard Rule 6: Immutability) and audit logging.
 *     5. Tamper-evident integrity re-verification.
 *
 * Complies with:
 *   - Hard Rule 1 (No money movement / records only)
 *   - Hard Rule 4 (Zero AI in contract drafting)
 *   - Hard Rule 6 (Locked agreements are immutable)
 *   - Hard Rule 9 (Honest verification: verified | mismatch | not_anchored)
 *
 * Follows naming convention: foldername.filename.extension
 */

import {
  createAgreement,
  findAgreementById,
  findAgreementsForUser,
  findActiveOrSignedTenancyForTenant,
  updateAgreementTerms,
  recordConfirmation,
  recordSignature,
  updateAgreementChainStatus,
} from "../db/repositories/repositories.agreement";
import {
  recordAuditLog,
  findUserById,
  ensureDefaultWalletForUser,
  updateUserProfile,
} from "../db/repositories/repositories.user";
import { findListingById, updateListingStatus } from "../db/repositories/repositories.listing";
import { ensureCommunityForListing } from "../db/repositories/repositories.community";
import { isPlaceholderWalletAddress } from "./services.auth";
import { hashAgreementTerms } from "../lib/lib.hasher";
import { getDeploymentManifest } from "../blockchain/client";
import { getAgreementSigningDigest } from "../blockchain/signatures";
import {
  createAgreementOnChain,
  submitAgreementSignaturesOnChain,
} from "../blockchain/services.relayer";
import { ethers } from "ethers";
import {
  CreateAgreementDraftInput,
  createAgreementDraftSchema,
  AgreementTerms,
  agreementTermsSchema,
} from "../validators/validators.agreement";
import { AgreementWithParties, DbAgreement } from "../types/types.agreement";

/**
 * Initiates a new digital tenancy agreement draft.
 * Computes canonical RFC 8785 hash and records audit log.
 *
 * @param userId - ID of initiating user (must be landlord or tenant)
 * @param input - Draft parameters and terms
 * @param auditContext - IP and user agent for audit logging
 * @returns The newly created DbAgreement row
 */
export async function initiateAgreementDraft(
  userId: string,
  input: CreateAgreementDraftInput,
  auditContext?: { ipAddress?: string; userAgent?: string }
): Promise<DbAgreement> {
  const validated = createAgreementDraftSchema.parse(input);

  // Validate initiating user is one of the designated contract parties and parties are distinct
  if (validated.landlordId === validated.tenantId) {
    throw new Error("Landlord and tenant must be distinct user accounts");
  }

  if (userId !== validated.landlordId && userId !== validated.tenantId) {
    throw new Error("Unauthorized: Initiator must be either the landlord or tenant");
  }

  // Enforce single active/signed tenancy per tenant until move-out settlement is completed
  const existingTenancy = await findActiveOrSignedTenancyForTenant(validated.tenantId);
  if (existingTenancy) {
    throw new Error(
      "You already have an active or signed rental agreement on another property. Complete move-out settlement on your current tenancy before renting another home."
    );
  }

  if (validated.propertyId) {
    const listing = await findListingById(validated.propertyId);
    if (!listing || listing.author_id !== validated.landlordId) {
      throw new Error(
        "Unauthorized: Specified property listing does not exist or does not belong to the designated landlord"
      );
    }
    if (listing.status !== "active") {
      throw new Error(
        `This property is not available for rent (current status: ${listing.status}).`
      );
    }
  }

  // Compute canonical RFC 8785 hash
  const { bytes32Hash } = hashAgreementTerms(validated.terms);

  const agreement = await createAgreement({
    ...validated,
    agreementHash: bytes32Hash,
  });

  // Record audit log
  await recordAuditLog({
    userId,
    action: "AGREEMENT_DRAFT_CREATED",
    entityType: "agreement",
    entityId: agreement.id,
    payload: {
      templateType: agreement.template_type,
      monthlyRentBdt: agreement.monthly_rent_bdt,
      landlordId: agreement.landlord_id,
      tenantId: agreement.tenant_id,
      agreementHash: agreement.agreement_hash,
    },
    ipAddress: auditContext?.ipAddress,
  });

  return agreement;
}

/**
 * Retrieves full agreement details including party profiles and wallet addresses.
 *
 * @param id - Agreement UUID
 * @param requestingUserId - Requesting user UUID (must be party or admin)
 * @returns AgreementWithParties
 */
export async function getAgreementDetails(
  id: string,
  requestingUserId: string
): Promise<AgreementWithParties> {
  const agreement = await findAgreementById(id);
  if (!agreement) {
    throw new Error(`Agreement with ID '${id}' not found`);
  }

  // Authorization check: User must be landlord or tenant
  if (
    requestingUserId !== agreement.landlord_id &&
    requestingUserId !== agreement.tenant_id
  ) {
    throw new Error("Unauthorized: Only contract participants can view agreement details");
  }

  return agreement;
}

/**
 * Lists all agreements for a given user.
 *
 * @param userId - User UUID
 * @returns Array of agreements
 */
export async function listUserAgreements(
  userId: string
): Promise<AgreementWithParties[]> {
  return findAgreementsForUser(userId);
}

/**
 * Modifies agreement terms prior to locking.
 * Resets status to 'draft' so both parties must review the newly computed hash.
 *
 * @param userId - Requesting user UUID
 * @param agreementId - Agreement UUID
 * @param newTerms - Updated agreement terms
 * @param auditContext - IP for audit logging
 * @returns Updated DbAgreement
 */
export async function modifyAgreementTerms(
  userId: string,
  agreementId: string,
  newTerms: AgreementTerms,
  auditContext?: { ipAddress?: string }
): Promise<DbAgreement> {
  const existing = await findAgreementById(agreementId);
  if (!existing) {
    throw new Error(`Agreement with ID '${agreementId}' not found`);
  }

  if (userId !== existing.landlord_id && userId !== existing.tenant_id) {
    throw new Error("Unauthorized: Only participants can modify terms");
  }

  if (
    existing.status === "locked" ||
    existing.status === "completed" ||
    existing.status === "terminated"
  ) {
    throw new Error("Hard Rule 6 Violation: Locked agreements are immutable and cannot be edited");
  }

  const validatedTerms = agreementTermsSchema.parse(newTerms);
  const { bytes32Hash } = hashAgreementTerms(validatedTerms);

  const updated = await updateAgreementTerms(agreementId, validatedTerms, bytes32Hash);
  if (!updated) {
    throw new Error("Failed to update agreement terms");
  }

  // Audit log terms revision
  await recordAuditLog({
    userId,
    action: "AGREEMENT_TERMS_MODIFIED",
    entityType: "agreement",
    entityId: agreementId,
    payload: {
      newHash: bytes32Hash,
      previousHash: existing.agreement_hash,
    },
    ipAddress: auditContext?.ipAddress,
  });

  return updated;
}

/**
 * Records a participant's confirmation of draft agreement terms.
 * Both landlord and tenant must confirm before status advances to 'confirmed'.
 *
 * @param userId - Requesting user UUID
 * @param agreementId - Agreement UUID
 * @returns Updated DbAgreement
 */
export async function confirmAgreement(
  userId: string,
  agreementId: string,
  auditContext?: { ipAddress?: string }
): Promise<DbAgreement> {
  const existing = await findAgreementById(agreementId);
  if (!existing) {
    throw new Error(`Agreement with ID '${agreementId}' not found`);
  }

  let role: "landlord" | "tenant";
  if (userId === existing.landlord_id) {
    role = "landlord";
  } else if (userId === existing.tenant_id) {
    role = "tenant";
  } else {
    throw new Error("Unauthorized: Only contract participants can confirm terms");
  }

  if (existing.status !== "draft" && existing.status !== "pending_confirmation") {
    throw new Error(`Cannot confirm agreement in status: ${existing.status}`);
  }

  const updated = await recordConfirmation(agreementId, role);
  if (!updated) {
    throw new Error("Failed to record agreement confirmation");
  }

  await recordAuditLog({
    userId,
    action: "AGREEMENT_CONFIRMED",
    entityType: "agreement",
    entityId: agreementId,
    payload: {
      role,
      previousStatus: existing.status,
      newStatus: updated.status,
      bothConfirmed: updated.status === "confirmed",
      agreementHash: existing.agreement_hash,
    },
    ipAddress: auditContext?.ipAddress,
  });

  return updated;
}

/**
 * Records an online digital cryptographic signature (EIP-712 structured data).
 * When both landlord and tenant have signed, locks the agreement and seals the hash.
 *
 * @param userId - Signing user UUID
 * @param agreementId - Agreement UUID
 * @param signature - Cryptographic signature string
 * @param auditContext - IP for audit logging
 * @returns Updated DbAgreement
 */
export async function signAgreementOnline(
  userId: string,
  agreementId: string,
  signature: string,
  auditContext?: { ipAddress?: string }
): Promise<DbAgreement> {
  const existing = await findAgreementById(agreementId);
  if (!existing) {
    throw new Error(`Agreement with ID '${agreementId}' not found`);
  }

  if (existing.status === "locked" || existing.status === "completed" || existing.status === "terminated") {
    throw new Error("Agreement is already locked and fully executed");
  }

  if (existing.status !== "confirmed") {
    throw new Error(
      `Agreement must be confirmed by both parties before cryptographic signing (current status: ${existing.status})`
    );
  }

  let role: "landlord" | "tenant";

  if (userId === existing.landlord_id) {
    if (existing.landlord_signed_at) {
      throw new Error("Landlord signature has already been recorded for this agreement");
    }
    role = "landlord";
  } else if (userId === existing.tenant_id) {
    if (existing.tenant_signed_at) {
      throw new Error("Tenant signature has already been recorded for this agreement");
    }
    const existingTenancy = await findActiveOrSignedTenancyForTenant(userId, agreementId);
    if (existingTenancy) {
      throw new Error(
        "You already have an active or signed rental agreement on another property. Complete move-out settlement on your current tenancy before signing a new agreement."
      );
    }
    role = "tenant";
  } else {
    throw new Error("Unauthorized: Signer is not a recognized party to this contract");
  }

  // Mandatory ECDSA signature verification (fail-closed)
  // If caller requests default profile wallet (no MetaMask), sign with their custodial key
  let signerUser = await findUserById(userId);
  let resolvedSignature = signature.trim();

  const hexAgreementId = existing.id.startsWith("0x")
    ? existing.id
    : ethers.keccak256(ethers.toUtf8Bytes(existing.id));

  const manifest = getDeploymentManifest();
  const boundDigest = getAgreementSigningDigest(
    manifest.chainId,
    manifest.contracts.AgreementRecord,
    hexAgreementId,
    existing.agreement_hash
  );

  if (resolvedSignature === "__USE_DEFAULT_WALLET__") {
    const ensured = await ensureDefaultWalletForUser(userId);
    if (
      ensured.user.wallet_address?.toLowerCase() !==
      ensured.defaultWalletAddress.toLowerCase()
    ) {
      signerUser =
        (await updateUserProfile(userId, {
          walletAddress: ensured.defaultWalletAddress,
        })) ?? ensured.user;
    } else {
      signerUser = ensured.user;
    }
    const defaultSigner = new ethers.Wallet(ensured.privateKey);
    resolvedSignature = await defaultSigner.signMessage(
      ethers.getBytes(boundDigest)
    );
  }

  if (!signerUser?.wallet_address) {
    throw new Error("Signer wallet address is required before cryptographic signing");
  }
  if (isPlaceholderWalletAddress(signerUser.email, signerUser.wallet_address)) {
    throw new Error(
      "A connected external wallet address is required before cryptographic agreement signing"
    );
  }

  if (!/^0x[a-fA-F0-9]{130,132}$/.test(resolvedSignature)) {
    throw new Error("Invalid cryptographic signature format");
  }

  try {
    const recovered = ethers.recoverAddress(
      ethers.hashMessage(ethers.getBytes(boundDigest)),
      resolvedSignature
    );

    if (recovered.toLowerCase() !== signerUser.wallet_address.toLowerCase()) {
      throw new Error(
        "Invalid cryptographic signature: recovered wallet does not match authorized signer"
      );
    }
  } catch (sigErr: any) {
    if (
      sigErr.message?.includes("Invalid cryptographic signature") ||
      sigErr.message?.includes("Contracts manifest not found")
    ) {
      throw sigErr;
    }
    throw new Error("Invalid cryptographic signature: failed ECDSA verification");
  }

  const updated = await recordSignature(agreementId, role, resolvedSignature);
  if (!updated) {
    throw new Error("Failed to record agreement signature");
  }
  const isNowLocked = updated.status === "locked";
  let finalAgreement: DbAgreement = updated;

  if (isNowLocked) {
    // Attempt on-chain anchoring via Sepolia Relayer (Hard Rule 9: report honest chain_status)
    try {
      const manifest = getDeploymentManifest();
      const hexAgreementId = existing.id.startsWith("0x")
        ? existing.id
        : ethers.keccak256(ethers.toUtf8Bytes(existing.id));
      const hexPropertyId = existing.property_id
        ? existing.property_id.startsWith("0x")
          ? existing.property_id
          : ethers.keccak256(ethers.toUtf8Bytes(existing.property_id))
        : ethers.ZeroHash;

      const landlordUser = await findUserById(existing.landlord_id);
      const tenantUser = await findUserById(existing.tenant_id);
      const landlordSig =
        role === "landlord" ? resolvedSignature : existing.landlord_signature || "";
      const tenantSig =
        role === "tenant" ? resolvedSignature : existing.tenant_signature || "";

      if (
        landlordUser?.wallet_address &&
        tenantUser?.wallet_address &&
        landlordUser.wallet_address.toLowerCase() !== tenantUser.wallet_address.toLowerCase() &&
        landlordSig &&
        tenantSig
      ) {
        const startTs = Math.floor(new Date(existing.start_date).getTime() / 1000);
        const endTs = Math.floor(new Date(existing.end_date).getTime() / 1000);
        const templateIdx =
          existing.template_type === "SubletRoom"
            ? 1
            : existing.template_type === "CommercialShop"
              ? 2
              : 0;

        await createAgreementOnChain({
          agreementId: hexAgreementId,
          propertyId: hexPropertyId,
          landlordWallet: landlordUser.wallet_address,
          tenantWallet: tenantUser.wallet_address,
          agreementHash: existing.agreement_hash,
          rentAmountBdtPaisa: Math.round(Number(existing.monthly_rent_bdt) * 100),
          depositAmountBdtPaisa: Math.round(Number(existing.deposit_bdt) * 100),
          startTimestamp: startTs,
          endTimestamp: endTs,
          noticePeriodDays: existing.notice_period_days,
          rentDueDay: existing.rent_due_day,
          templateTypeIndex: templateIdx,
        });

        const sigResult = await submitAgreementSignaturesOnChain(
          hexAgreementId,
          landlordSig,
          tenantSig
        );

        const chainStatus = sigResult.status === "success" ? "verified" : "mismatch";
        const anchored = await updateAgreementChainStatus(
          agreementId,
          chainStatus,
          sigResult.txHash,
          manifest.contracts.AgreementRecord
        );
        if (anchored) {
          finalAgreement = anchored;
        }
      }
    } catch (chainErr) {
      console.error("[signAgreementOnline] On-chain anchoring failed:", chainErr);
      const unavailable = await updateAgreementChainStatus(
        agreementId,
        "chain_unavailable"
      );
      if (unavailable) {
        finalAgreement = unavailable;
      }
    }
  }

  if (isNowLocked && existing.property_id) {
    await updateListingStatus(existing.property_id, existing.landlord_id, "rented");
    const listing = await findListingById(existing.property_id);
    await ensureCommunityForListing({
      listingId: existing.property_id,
      name: listing?.title || "Apartment Community",
      address: listing?.address || "",
      area: listing?.area || "Dhaka",
      landlordId: existing.landlord_id,
      tenantId: existing.tenant_id,
    });
  }

  // Audit log signature
  await recordAuditLog({
    userId,
    action: isNowLocked ? "AGREEMENT_LOCKED" : "AGREEMENT_SIGNED",
    entityType: "agreement",
    entityId: agreementId,
    payload: {
      role,
      isLocked: isNowLocked,
      agreementHash: existing.agreement_hash,
      chainStatus: finalAgreement.chain_status,
      chainTxHash: finalAgreement.chain_tx_hash,
    },
    ipAddress: auditContext?.ipAddress,
  });

  return finalAgreement;
}

/**
 * Re-computes the RFC 8785 canonical hash from stored terms_json and compares it
 * against the persisted agreement_hash to assert complete off-chain tamper-evidence.
 *
 * @param agreementId - Agreement UUID
 * @returns Integrity verification report
 */
export async function verifyAgreementIntegrity(agreementId: string): Promise<{
  agreementId: string;
  isTamperEvident: boolean;
  computedHash: string;
  storedHash: string;
  chainStatus: string;
}> {
  const agreement = await findAgreementById(agreementId);
  if (!agreement) {
    throw new Error(`Agreement with ID '${agreementId}' not found`);
  }

  const { bytes32Hash } = hashAgreementTerms(agreement.terms_json);
  const isTamperEvident = bytes32Hash === agreement.agreement_hash;

  return {
    agreementId,
    isTamperEvident,
    computedHash: bytes32Hash,
    storedHash: agreement.agreement_hash,
    chainStatus: agreement.chain_status,
  };
}
