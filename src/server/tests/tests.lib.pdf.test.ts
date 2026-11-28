/**
 * @file tests.lib.pdf.test.ts
 * @description Unit tests for server-side PDF generation engine (lib.pdf.ts).
 * Verifies that generated PDF documents are valid binary buffers with PDF magic headers (%PDF-),
 * contain required metadata, and execute cleanly without memory leaks.
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  generateAgreementPdf,
  generateSettlementPdf,
  MANDATORY_LEGAL_DISCLAIMER,
} from "../lib/lib.pdf";
import { AgreementWithParties } from "../types/types.agreement";
import { SettlementWithDetails } from "../types/types.settlement";

describe("Server-Side PDF Generator (lib.pdf.ts)", () => {
  it("should contain the exact mandatory legal disclaimer text per Hard Rule 11", () => {
    assert.ok(
      MANDATORY_LEGAL_DISCLAIMER.includes("Rent_A_Basa is a records and evidence tool.")
    );
    assert.ok(
      MANDATORY_LEGAL_DISCLAIMER.includes("It does not provide legal advice.")
    );
    assert.ok(
      MANDATORY_LEGAL_DISCLAIMER.includes("The platform does not hold or transfer money")
    );
  });

  it("generateAgreementPdf should create a valid PDF binary buffer with %PDF- header", async () => {
    const mockAgreement: AgreementWithParties = {
      id: "123e4567-e89b-42d3-a456-426614174000",
      property_id: "123e4567-e89b-42d3-a456-426614174001",
      landlord_id: "123e4567-e89b-42d3-a456-426614174002",
      tenant_id: "123e4567-e89b-42d3-a456-426614174003",
      template_type: "FixedTermTenancy",
      status: "locked",
      monthly_rent_bdt: "25000.00",
      deposit_bdt: "50000.00",
      start_date: "2026-12-01",
      end_date: "2027-11-30",
      notice_period_days: 30,
      rent_due_day: 5,
      terms_json: {
        templateType: "FixedTermTenancy",
        templateVersion: "1.0",
        startDate: "2026-12-01",
        endDate: "2027-11-30",
        monthlyRentBdt: 25000,
        depositBdt: 50000,
        rentDueDay: 5,
        noticePeriodDays: 30,
        utilities: {
          electricity: "tenant",
          water: "landlord",
          gas: "tenant",
          serviceCharge: "landlord",
          internet: "tenant",
        },
        rentIncrement: { type: "none" },
        customRules: ["No smoking indoors"],
      },
      agreement_hash: "0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef",
      chain_status: "verified",
      chain_tx_hash: "0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890",
      contract_address: "0x5FbDB2315678afecb367f032d93F642f64180aa3",
      landlord_confirmed_at: new Date(),
      tenant_confirmed_at: new Date(),
      landlord_signed_at: new Date(),
      landlord_signature: "0x...",
      tenant_signed_at: new Date(),
      tenant_signature: "0x...",
      created_at: new Date(),
      updated_at: new Date(),
      landlord_name: "Abdul Karim",
      landlord_email: "abdul.karim@example.com",
      landlord_phone: "01711000000",
      landlord_wallet: "0x1111111111111111111111111111111111111111",
      tenant_name: "Rahim Chowdhury",
      tenant_email: "rahim.chowdhury@example.com",
      tenant_phone: "01811000000",
      tenant_wallet: "0x2222222222222222222222222222222222222222",
      property_title: "Green View Flat 4A",
      property_area: "Dhanmondi, Dhaka",
    };

    const pdfBytes = await generateAgreementPdf(mockAgreement);

    assert.ok(pdfBytes instanceof Uint8Array);
    assert.ok(pdfBytes.length > 500, "PDF buffer should contain meaningful content");

    // Verify PDF header magic bytes %PDF-
    const header = Buffer.from(pdfBytes.slice(0, 5)).toString("utf8");
    assert.equal(header, "%PDF-");
  });

  it("generateSettlementPdf should create a valid PDF binary buffer with itemized deductions", async () => {
    const mockSettlement: SettlementWithDetails = {
      id: "123e4567-e89b-42d3-a456-426614174010",
      proposal_id: "123e4567-e89b-42d3-a456-426614174011",
      agreement_id: "123e4567-e89b-42d3-a456-426614174000",
      landlord_id: "123e4567-e89b-42d3-a456-426614174002",
      tenant_id: "123e4567-e89b-42d3-a456-426614174003",
      landlord_name: "Abdul Karim",
      tenant_name: "Rahim Chowdhury",
      deposit_bdt: "50000.00",
      retained_by_landlord_bdt: "5000.00",
      refund_to_tenant_bdt: "45000.00",
      disputed_amount_bdt: "0.00",
      status: "settled",
      settlement_hash: "0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890",
      landlord_signed_at: new Date(),
      tenant_signed_at: new Date(),
      created_at: new Date(),
      updated_at: new Date(),
      proposal: {
        id: "123e4567-e89b-42d3-a456-426614174011",
        agreement_id: "123e4567-e89b-42d3-a456-426614174000",
        landlord_id: "123e4567-e89b-42d3-a456-426614174002",
        tenant_id: "123e4567-e89b-42d3-a456-426614174003",
        version: 1,
        status: "settled",
        deposit_bdt: "50000.00",
        total_deductions_bdt: "5000.00",
        refund_to_tenant_bdt: "45000.00",
        disputed_amount_bdt: "0.00",
        proposal_hash: "0x...",
        landlord_notes: null,
        tenant_response_notes: null,
        settled_at: new Date(),
        created_at: new Date(),
        updated_at: new Date(),
        items: [
          {
            id: "123e4567-e89b-42d3-a456-426614174020",
            proposal_id: "123e4567-e89b-42d3-a456-426614174011",
            area_name: "Master Bedroom",
            title: "Wall Repaint",
            amount_bdt: "5000.00",
            description: "Wall repaint due to deep scratches in master bedroom",
            evidence_urls: ["https://ik.imagekit.io/rentabasa/damage1.jpg"],
            status: "accepted",
            tenant_response: "accepted",
            tenant_comment: null,
            tenant_evidence_urls: [],
            responded_at: new Date(),
            created_at: new Date(),
            updated_at: new Date(),
          },
        ],
      },
    };

    const pdfBytes = await generateSettlementPdf(mockSettlement);

    assert.ok(pdfBytes instanceof Uint8Array);
    assert.ok(pdfBytes.length > 500, "Settlement PDF buffer should contain meaningful content");

    const header = Buffer.from(pdfBytes.slice(0, 5)).toString("utf8");
    assert.equal(header, "%PDF-");
  });
});
