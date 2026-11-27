import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

/**
 * Rent_A_Basa - Hardhat Ignition Deployment Module
 * Module: RentABasaModule
 *
 * Deploys and wires the 3 core smart contracts in dependency order:
 *   1. AgreementRecord: Tenancy agreement lifecycle & signature anchor
 *   2. PaymentRecord: Offline payment & deposit receipt ledger (references AgreementRecord)
 *   3. TenancyReview: Tenancy reputation & trust score registry (references AgreementRecord)
 *
 * Hard Rules:
 *   - Hard Rule 1: Zero money movement (no payable functions, ether transfers revert).
 *   - Hard Rule 2: Zero PII on-chain (hashes, integers, and pseudonymous addresses only).
 *   - Hard Rule 3: Test or private networks only (enforced via ChainGuard).
 */
export default buildModule("RentABasaModule", (m) => {
  // Relayer address defaults to account 0 if not explicitly overridden
  const relayerAddress = m.getParameter("relayerAddress", m.getAccount(0));

  // 1. Deploy AgreementRecord
  const agreementRecord = m.contract("AgreementRecord", [relayerAddress]);

  // 2. Deploy PaymentRecord (injected with agreementRecord address & relayer)
  const paymentRecord = m.contract("PaymentRecord", [agreementRecord, relayerAddress]);

  // 3. Deploy TenancyReview (injected with agreementRecord address & relayer)
  const tenancyReview = m.contract("TenancyReview", [agreementRecord, relayerAddress]);

  return {
    agreementRecord,
    paymentRecord,
    tenancyReview,
  };
});
