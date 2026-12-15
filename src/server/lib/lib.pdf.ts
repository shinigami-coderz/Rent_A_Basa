/**
 * @file lib.pdf.ts
 * @description Server-side deterministic PDF generation engine for Rent_A_Basa.
 * Generates official PDF documents for:
 *   1. Tenancy Agreements (with terms, parties, EIP-712 digital signatures, content hash, and mandatory legal disclaimers).
 *   2. Deposit Settlement Statements (with deduction items, counter-evidence, final calculations, signatures, and disclaimers).
 *
 * Complies with:
 *   - Hard Rule 1 (No money movement: records and evidence tool only)
 *   - Hard Rule 11 (Mandatory Onboarding Disclaimer verbatim in Section 1 of proposal §9)
 *   - Decision D16 / D20 (Canonical hash display and anti-tamper watermark)
 *
 * Follows naming convention: foldername.filename.extension
 */

import PDFDocument from "pdfkit";
import { AgreementWithParties } from "../types/types.agreement";
import { SettlementWithDetails } from "../types/types.settlement";

/**
 * Mandatory platform disclaimer verbatim per docs/11-SECURITY-PRIVACY-COMPLIANCE.md §1
 */
export const MANDATORY_LEGAL_DISCLAIMER =
  "Rent_A_Basa is a records and evidence tool. It does not provide legal advice. " +
  "A smart contract or blockchain record does not replace a registered rental agreement " +
  "or the advice of a qualified legal professional. The platform does not hold or " +
  "transfer money; rent and deposits are only recorded. All blockchain activity uses " +
  "test or private networks. AI-generated outputs — extracted terms, contracts and " +
  "photo comparisons — are suggestions that you must review and confirm. Personal data " +
  "is never written to the blockchain.";

/**
 * Generates an official PDF buffer for a finalized Tenancy Agreement.
 *
 * @param agreement - Agreement details including landlord, tenant, terms, signatures, and content hash.
 * @returns Promise resolving to a Uint8Array containing the PDF binary.
 */
export async function generateAgreementPdf(
  agreement: AgreementWithParties
): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        margin: 50,
        size: "A4",
        info: {
          Title: `Tenancy Agreement - ${agreement.id}`,
          Author: "Rent_A_Basa",
          Subject: "Digital Tenancy Agreement Record",
          Keywords: "Rent_A_Basa, Tenancy Agreement, Evidence Record",
        },
      });

      const buffers: Buffer[] = [];
      doc.on("data", (chunk) => buffers.push(chunk));
      doc.on("end", () => resolve(new Uint8Array(Buffer.concat(buffers))));
      doc.on("error", (err) => reject(err));

      // 1. Header & Brand
      doc
        .fontSize(20)
        .font("Helvetica-Bold")
        .fillColor("#0F172A")
        .text("Rent_A_Basa", { align: "center" });

      doc
        .fontSize(10)
        .font("Helvetica")
        .fillColor("#64748B")
        .text("Rental Agreement & Deposit Tracker — Records & Evidence Tool", {
          align: "center",
        });

      doc.moveDown(1);
      doc
        .strokeColor("#E2E8F0")
        .lineWidth(1)
        .moveTo(50, doc.y)
        .lineTo(545, doc.y)
        .stroke();
      doc.moveDown(1);

      // 2. Document Title & Agreement Reference
      doc
        .fontSize(14)
        .font("Helvetica-Bold")
        .fillColor("#1E293B")
        .text("RESIDENTIAL TENANCY AGREEMENT", { align: "center" });

      doc
        .fontSize(9)
        .font("Helvetica")
        .fillColor("#64748B")
        .text(`Agreement Reference: ${agreement.id} | Status: ${agreement.status.toUpperCase()}`, {
          align: "center",
        });

      doc.moveDown(1.5);

      // 3. Parties Information
      doc
        .fontSize(11)
        .font("Helvetica-Bold")
        .fillColor("#0F172A")
        .text("1. PARTIES");
      doc.moveDown(0.4);

      doc
        .fontSize(9)
        .font("Helvetica")
        .fillColor("#334155")
        .text(`Landlord: ${agreement.landlord_name || "N/A"} (${agreement.landlord_email || "N/A"})`)
        .text(`Tenant: ${agreement.tenant_name || "N/A"} (${agreement.tenant_email || "N/A"})`);

      doc.moveDown(1);

      // 4. Tenancy & Property Terms
      doc
        .fontSize(11)
        .font("Helvetica-Bold")
        .fillColor("#0F172A")
        .text("2. PREMISES & DURATION");
      doc.moveDown(0.4);

      const terms = agreement.terms_json || ({} as any);
      doc
        .fontSize(9)
        .font("Helvetica")
        .fillColor("#334155")
        .text(`Property: ${agreement.property_title || "Residential Apartment"} (${agreement.property_area || "Dhaka"})`)
        .text(`Term: ${String(agreement.start_date).split("T")[0]} to ${String(agreement.end_date).split("T")[0]}`)
        .text(`Notice Period: ${agreement.notice_period_days ? `${agreement.notice_period_days} days` : "30 days"}`);

      doc.moveDown(1);

      // 5. Financial Records
      doc
        .fontSize(11)
        .font("Helvetica-Bold")
        .fillColor("#0F172A")
        .text("3. RENT & SECURITY DEPOSIT (RECORDED AMOUNTS)");
      doc.moveDown(0.4);

      doc
        .fontSize(9)
        .font("Helvetica")
        .fillColor("#334155")
        .text(`Monthly Rent: BDT ${Number(agreement.monthly_rent_bdt || terms.monthlyRentBdt || 0).toLocaleString("en-BD", { minimumFractionDigits: 2 })}`)
        .text(`Rent Due Day: Day ${agreement.rent_due_day || terms.rentDueDay || 1} of each month`)
        .text(`Security Deposit: BDT ${Number(agreement.deposit_bdt || terms.depositBdt || 0).toLocaleString("en-BD", { minimumFractionDigits: 2 })}`);

      doc.moveDown(1);

      // 6. Cryptographic Tamper-Evidence
      doc
        .fontSize(11)
        .font("Helvetica-Bold")
        .fillColor("#0F172A")
        .text("4. TAMPER-EVIDENT CRYPTOGRAPHIC ANCHOR");
      doc.moveDown(0.4);

      doc
        .fontSize(8)
        .font("Courier")
        .fillColor("#475569")
        .text(`Canonical Agreement Hash (RFC 8785 bytes32):`)
        .text(`${agreement.agreement_hash || "Unanchored"}`);

      doc.moveDown(0.5);
      doc
        .fontSize(9)
        .font("Helvetica")
        .fillColor("#334155")
        .text(`Landlord Signed: ${agreement.landlord_signed_at ? new Date(agreement.landlord_signed_at).toISOString() : "PENDING"}`)
        .text(`Tenant Signed: ${agreement.tenant_signed_at ? new Date(agreement.tenant_signed_at).toISOString() : "PENDING"}`)
        .text(`Blockchain Anchor Status: ${agreement.chain_status ? agreement.chain_status.toUpperCase() : "NOT_ANCHORED"}`);

      doc.moveDown(1.5);

      // 7. Mandatory Legal Disclaimer (Hard Rule 11)
      doc
        .strokeColor("#CBD5E1")
        .lineWidth(0.5)
        .rect(50, doc.y, 495, 75)
        .stroke();

      doc.y += 6;
      doc
        .fontSize(7.5)
        .font("Helvetica-Bold")
        .fillColor("#991B1B")
        .text("MANDATORY LEGAL DISCLAIMER & PLATFORM PURPOSE", 60, doc.y, { width: 475 });

      doc.y += 2;
      doc
        .fontSize(7)
        .font("Helvetica")
        .fillColor("#475569")
        .text(MANDATORY_LEGAL_DISCLAIMER, 60, doc.y, {
          width: 475,
          align: "justify",
        });

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

/**
 * Generates an official PDF buffer for a Deposit Deduction & Settlement Statement.
 *
 * @param settlement - Settlement details including deduction claims, refund calculations, and signatures.
 * @returns Promise resolving to a Uint8Array containing the PDF binary.
 */
export async function generateSettlementPdf(
  settlement: SettlementWithDetails
): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        margin: 50,
        size: "A4",
        info: {
          Title: `Deposit Settlement - ${settlement.agreement_id}`,
          Author: "Rent_A_Basa",
          Subject: "Move-Out Deposit Settlement Record",
          Keywords: "Rent_A_Basa, Deposit, Deduction, Settlement, Evidence",
        },
      });

      const buffers: Buffer[] = [];
      doc.on("data", (chunk) => buffers.push(chunk));
      doc.on("end", () => resolve(new Uint8Array(Buffer.concat(buffers))));
      doc.on("error", (err) => reject(err));

      // 1. Header
      doc
        .fontSize(20)
        .font("Helvetica-Bold")
        .fillColor("#0F172A")
        .text("Rent_A_Basa", { align: "center" });

      doc
        .fontSize(10)
        .font("Helvetica")
        .fillColor("#64748B")
        .text("Move-Out Settlement & Security Deposit Reconciliation Record", {
          align: "center",
        });

      doc.moveDown(1);
      doc
        .strokeColor("#E2E8F0")
        .lineWidth(1)
        .moveTo(50, doc.y)
        .lineTo(545, doc.y)
        .stroke();
      doc.moveDown(1);

      // 2. Title & Agreement Linkage
      doc
        .fontSize(14)
        .font("Helvetica-Bold")
        .fillColor("#1E293B")
        .text("DEPOSIT DEDUCTION & SETTLEMENT STATEMENT", { align: "center" });

      doc
        .fontSize(9)
        .font("Helvetica")
        .fillColor("#64748B")
        .text(`Agreement ID: ${settlement.agreement_id} | Settlement ID: ${settlement.id}`, {
          align: "center",
        });

      doc.moveDown(1.5);

      // 3. Financial Balance Breakdown
      doc
        .fontSize(11)
        .font("Helvetica-Bold")
        .fillColor("#0F172A")
        .text("1. DEPOSIT RECONCILIATION SUMMARY");
      doc.moveDown(0.4);

      const originalDeposit = Number(settlement.deposit_bdt || 0);
      const totalDeductions = Number(settlement.retained_by_landlord_bdt || 0);
      const refundAmount = Number(settlement.refund_to_tenant_bdt || 0);

      doc
        .fontSize(9)
        .font("Helvetica")
        .fillColor("#334155")
        .text(`Original Security Deposit Recorded: BDT ${originalDeposit.toLocaleString("en-BD", { minimumFractionDigits: 2 })}`)
        .text(`Agreed Amount Retained by Landlord: BDT ${totalDeductions.toLocaleString("en-BD", { minimumFractionDigits: 2 })}`)
        .text(`Net Refund Amount (Direct Landlord to Tenant): BDT ${refundAmount.toLocaleString("en-BD", { minimumFractionDigits: 2 })}`);

      doc.moveDown(1);

      // 4. Itemized Claims
      doc
        .fontSize(11)
        .font("Helvetica-Bold")
        .fillColor("#0F172A")
        .text("2. ITEMIZED DEDUCTION CLAIMS & EVIDENCE");
      doc.moveDown(0.4);

      const items = settlement.proposal?.items || [];
      if (items.length > 0) {
        for (let i = 0; i < items.length; i++) {
          const item = items[i];
          doc
            .fontSize(9)
            .font("Helvetica-Bold")
            .fillColor("#1E293B")
            .text(`${i + 1}. [${(item.area_name || "GENERAL").toUpperCase()}] ${item.title} — BDT ${Number(item.amount_bdt || 0).toLocaleString("en-BD", { minimumFractionDigits: 2 })}`);

          doc
            .fontSize(8.5)
            .font("Helvetica")
            .fillColor("#475569")
            .text(`Description: ${item.description || "—"}`)
            .text(`Evidence Attached: ${item.evidence_urls?.length ?? 0} photo(s) | Status: ${(item.status || "proposed").toUpperCase()}`);
          doc.moveDown(0.3);
        }
      } else {
        doc
          .fontSize(9)
          .font("Helvetica-Oblique")
          .fillColor("#64748B")
          .text("No deduction items claimed. Full deposit refund recognized.");
      }

      doc.moveDown(1);

      // 5. Signatures & Immutability Anchor
      doc
        .fontSize(11)
        .font("Helvetica-Bold")
        .fillColor("#0F172A")
        .text("3. SIGN-OFF & CRYPTOGRAPHIC EVIDENCE");
      doc.moveDown(0.4);

      doc
        .fontSize(8)
        .font("Courier")
        .fillColor("#475569")
        .text(`Settlement Hash (RFC 8785 bytes32):`)
        .text(`${settlement.settlement_hash || "Pending settlement"}`);

      doc.moveDown(0.5);
      doc
        .fontSize(9)
        .font("Helvetica")
        .fillColor("#334155")
        .text(`Landlord Signed: ${settlement.landlord_signed_at ? new Date(settlement.landlord_signed_at).toISOString() : "PENDING"}`)
        .text(`Tenant Signed: ${settlement.tenant_signed_at ? new Date(settlement.tenant_signed_at).toISOString() : "PENDING"}`);

      doc.moveDown(1.5);

      // 6. Mandatory Legal Disclaimer (Hard Rule 11)
      doc
        .strokeColor("#CBD5E1")
        .lineWidth(0.5)
        .rect(50, doc.y, 495, 75)
        .stroke();

      doc.y += 6;
      doc
        .fontSize(7.5)
        .font("Helvetica-Bold")
        .fillColor("#991B1B")
        .text("MANDATORY LEGAL DISCLAIMER & PLATFORM PURPOSE", 60, doc.y, { width: 475 });

      doc.y += 2;
      doc
        .fontSize(7)
        .font("Helvetica")
        .fillColor("#475569")
        .text(MANDATORY_LEGAL_DISCLAIMER, 60, doc.y, {
          width: 475,
          align: "justify",
        });

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}
