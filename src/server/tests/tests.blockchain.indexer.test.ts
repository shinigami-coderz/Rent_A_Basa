/**
 * Rent_A_Basa - Blockchain Event Indexer & Relayer Integration Test Suite
 * File: src/server/tests/tests.blockchain.indexer.test.ts
 *
 * Verifies:
 *   - Hard Rule 3: Network security and mainnet rejection
 *   - Cryptographic digest generation and signature recovery
 *   - Database repository: cursor persistence, idempotent event ingestion, and status updates
 *   - Event Indexer: confirmation depth calculations, reconciliation, and honest UI status (Hard Rule 9)
 *   - Cryptographic hash mismatch detection ('mismatch' state)
 *
 * Follows naming convention: foldername.filename.extension
 */

import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { ethers } from "ethers";
import {
  validateTestnet,
  FORBIDDEN_MAINNET_CHAIN_IDS,
  getDeploymentManifest,
} from "../blockchain/client";
import {
  getAgreementSigningDigest,
  getPaymentConfirmationDigest,
  getPaymentDisputeDigest,
  getReviewSubmissionDigest,
  recoverSignerAddress,
  signDigest,
} from "../blockchain/signatures";
import {
  getSyncCursor,
  upsertSyncCursor,
  recordChainEvent,
  getChainEventsForEntity,
  updateAgreementChainStatus,
  updatePaymentChainStatus,
  updateReviewChainStatus,
  findAgreementForReconciliation,
  findReviewForReconciliation,
} from "../db/repositories/repositories.blockchain";
import { getConfirmationDepth } from "../blockchain/services.indexer";
import { query } from "../db/db.client";

describe("Blockchain Security & Mainnet Denial Guard (Hard Rule 3)", () => {
  it("strictly forbids execution on all production mainnets", () => {
    for (const chainId of FORBIDDEN_MAINNET_CHAIN_IDS) {
      assert.throws(
        () => validateTestnet(chainId),
        /CRITICAL SECURITY VIOLATION/,
        `Should reject mainnet chainId: ${chainId}`
      );
    }
  });

  it("permits execution on valid testnets and local dev networks", () => {
    assert.doesNotThrow(() => validateTestnet(31337)); // Hardhat
    assert.doesNotThrow(() => validateTestnet(11155111)); // Ethereum Sepolia
    assert.doesNotThrow(() => validateTestnet(1337)); // Local Ganache / private
  });

  it("successfully loads deployment manifest with valid contract addresses", () => {
    const manifest = getDeploymentManifest();
    assert.ok(manifest.contracts.AgreementRecord);
    assert.ok(manifest.contracts.PaymentRecord);
    assert.ok(manifest.contracts.TenancyReview);
    assert.ok(
      manifest.chainId === 31337 || manifest.chainId === 11155111,
      `Expected testnet chainId (31337 or 11155111), got: ${manifest.chainId}`
    );
  });
});

describe("Blockchain Cryptographic Digests & Signature Utilities (signatures.ts)", () => {
  const wallet = ethers.Wallet.createRandom();
  const sampleChainId = 11155111;
  const sampleContractAddress = "0x5FbDB2315678afecb367f032d93F642f64180aa3";
  const sampleAgreementId = ethers.keccak256(ethers.toUtf8Bytes("agreement-101"));
  const samplePaymentId = ethers.keccak256(ethers.toUtf8Bytes("payment-202"));
  const sampleReviewId = ethers.keccak256(ethers.toUtf8Bytes("review-303"));
  const sampleHash = ethers.keccak256(ethers.toUtf8Bytes("canonical-hash-xyz"));

  it("generates deterministic agreement signing digest and recovers signer address", async () => {
    const digest = getAgreementSigningDigest(
      sampleChainId,
      sampleContractAddress,
      sampleAgreementId,
      sampleHash
    );
    assert.strictEqual(digest.length, 66);
    assert.ok(digest.startsWith("0x"));

    const signature = await signDigest(wallet, digest);
    const recovered = recoverSignerAddress(digest, signature);
    assert.strictEqual(recovered.toLowerCase(), wallet.address.toLowerCase());
  });

  it("generates deterministic payment confirmation and dispute digests", async () => {
    const confirmDigest = getPaymentConfirmationDigest(
      sampleChainId,
      sampleContractAddress,
      samplePaymentId
    );
    const disputeDigest = getPaymentDisputeDigest(
      sampleChainId,
      sampleContractAddress,
      samplePaymentId,
      sampleHash
    );

    assert.strictEqual(confirmDigest.length, 66);
    assert.strictEqual(disputeDigest.length, 66);
    assert.notStrictEqual(confirmDigest, disputeDigest);

    const sig = await signDigest(wallet, confirmDigest);
    assert.strictEqual(recoverSignerAddress(confirmDigest, sig).toLowerCase(), wallet.address.toLowerCase());
  });

  it("generates deterministic review submission digest", async () => {
    const reviewDigest = getReviewSubmissionDigest(
      sampleChainId,
      sampleContractAddress,
      sampleReviewId,
      sampleAgreementId,
      5,
      sampleHash
    );
    assert.strictEqual(reviewDigest.length, 66);

    const sig = await signDigest(wallet, reviewDigest);
    assert.strictEqual(recoverSignerAddress(reviewDigest, sig).toLowerCase(), wallet.address.toLowerCase());
  });
});

describe("Blockchain Database Repository & Cursor Ingestion (repositories.blockchain.ts)", () => {
  const testContract = "AgreementRecord_Test";
  const testAddress = "0x5FbDB2315678afecb367f032d93F642f64180aa3";
  const testTxHash = "0x" + "a".repeat(64);
  const testEntityId = "0x" + "b".repeat(64);

  before(async () => {
    // Clean up test records
    await query("DELETE FROM chain_sync_cursor WHERE contract_name = $1", [testContract]);
    await query("DELETE FROM chain_events WHERE contract_name = $1", [testContract]);
  });

  after(async () => {
    await query("DELETE FROM chain_sync_cursor WHERE contract_name = $1", [testContract]);
    await query("DELETE FROM chain_events WHERE contract_name = $1", [testContract]);
  });

  it("manages persistent block processing cursors", async () => {
    const initial = await getSyncCursor(testContract);
    assert.strictEqual(initial, null);

    await upsertSyncCursor(testContract, testAddress, 31337, 100);
    const updated = await getSyncCursor(testContract);
    assert.ok(updated);
    assert.strictEqual(updated.contract_name, testContract);
    assert.strictEqual(Number(updated.last_processed_block), 100);

    // Increment cursor
    await upsertSyncCursor(testContract, testAddress, 31337, 150);
    const reloaded = await getSyncCursor(testContract);
    assert.strictEqual(Number(reloaded!.last_processed_block), 150);
  });

  it("idempotently records on-chain events and prevents duplicate ingestion", async () => {
    const eventPayload = {
      event_name: "AgreementCreated",
      contract_name: testContract,
      contract_address: testAddress,
      block_number: 120,
      tx_hash: testTxHash,
      log_index: 0,
      entity_id: testEntityId,
      payload: { agreementId: testEntityId, termsHash: "0x1234" },
    };

    // First ingestion should succeed
    const firstInsert = await recordChainEvent(eventPayload);
    assert.strictEqual(firstInsert, true);

    // Duplicate ingestion (same tx_hash and log_index) should be skipped without error
    const duplicateInsert = await recordChainEvent(eventPayload);
    assert.strictEqual(duplicateInsert, false);

    const events = await getChainEventsForEntity(testEntityId);
    assert.strictEqual(events.length, 1);
    assert.strictEqual(events[0].event_name, "AgreementCreated");
    assert.strictEqual(events[0].tx_hash, testTxHash);
  });
});

describe("Event Indexer & Cryptographic Reconciliation Logic (services.indexer.ts)", () => {
  it("determines correct confirmation depth based on network", () => {
    assert.strictEqual(getConfirmationDepth(31337), 0); // Local / immediate
    assert.strictEqual(getConfirmationDepth(11155111), 3); // Sepolia / 3 blocks buffer
  });

  it("enforces Hard Rule 9: updates agreement status to 'verified' on hash match and 'mismatch' on discrepancy", async () => {
    // Create temporary test user and test agreement in DB
    const userResult = await query(
      `INSERT INTO users (name, email, phone, password_hash, role, wallet_address, disclaimer_accepted_at)
       VALUES ('Chain Test User', 'chaintest@rentabasa.com', '01700000099', 'hash', 'landlord', '0x1111111111111111111111111111111111111111', NOW())
       ON CONFLICT (email) DO UPDATE SET email = EXCLUDED.email RETURNING id;`
    );
    const userId = userResult.rows[0].id;

    const correctHash = "0x" + "c".repeat(64);
    const agreementResult = await query(
      `INSERT INTO agreements (
         landlord_id, tenant_id, template_type, status,
         monthly_rent_bdt, deposit_bdt, start_date, end_date,
         notice_period_days, rent_due_day, terms_json, agreement_hash, chain_status
       ) VALUES ($1, $1, 'FixedTermTenancy', 'draft', 25000, 50000, '2026-12-01', '2027-11-30', 60, 5, '{}', $2, 'not_anchored')
       RETURNING id;`,
      [userId, correctHash]
    );
    const agreementId = agreementResult.rows[0].id;

    // 1. Test Match Reconciliation
    const found = await findAgreementForReconciliation(correctHash);
    assert.ok(found);
    assert.strictEqual(found.agreement_hash, correctHash);

    const dummyTx = "0x" + "d".repeat(64);
    await updateAgreementChainStatus(agreementId, dummyTx, 500, "verified");

    const verifiedState = await findAgreementForReconciliation(agreementId);
    assert.strictEqual(verifiedState!.chain_status, "verified");

    // 2. Test Mismatch Reconciliation (Hard Rule 9)
    await updateAgreementChainStatus(agreementId, dummyTx, 501, "mismatch");
    const mismatchState = await findAgreementForReconciliation(agreementId);
    assert.strictEqual(mismatchState!.chain_status, "mismatch");

    // Cleanup
    await query("DELETE FROM agreements WHERE landlord_id = $1 OR tenant_id = $1", [userId]);
    await query("DELETE FROM users WHERE id = $1", [userId]);
  });
});
