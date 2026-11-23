/**
 * Rent_A_Basa - Agreement PDF Export Endpoint
 * File: src/app/api/v1/agreements/[id]/pdf/route.ts
 *
 * Description:
 *   Generates and streams an official, tamper-evident PDF document of a
 *   tenancy agreement with complete terms, signatures, canonical bytes32 hash,
 *   and mandatory legal disclaimers.
 *
 * Rules:
 *   - Only agreement participants (landlord or tenant) or admins can export.
 *   - Hard Rule 11: Includes the full verbatim onboarding disclaimer.
 *
 * Follows naming convention: foldername.filename.extension
 */

import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/server/lib/lib.auth";
import * as agreementRepo from "@/server/db/repositories/repositories.agreement";
import { generateAgreementPdf } from "@/server/lib/lib.pdf";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await authenticateRequest(req);
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const agreement = await agreementRepo.findAgreementById(id);

    if (!agreement) {
      return NextResponse.json(
        { error: "Agreement not found" },
        { status: 404 }
      );
    }

    // Verify authorization
    const isParticipant =
      agreement.landlord_id === auth.userId ||
      agreement.tenant_id === auth.userId ||
      auth.role === "admin";

    if (!isParticipant) {
      return NextResponse.json(
        { error: "Forbidden: You are not a party to this agreement" },
        { status: 403 }
      );
    }

    const pdfBuffer = await generateAgreementPdf(agreement);

    return new NextResponse(Buffer.from(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="agreement-${agreement.id.slice(0, 8)}.pdf"`,
        "Cache-Control": "private, no-cache, no-store, must-revalidate",
      },
    });
  } catch (error: any) {
    console.error("[Agreement PDF Export Error]", error);
    return NextResponse.json(
      { error: error?.message || "Internal server error generating agreement PDF" },
      { status: 500 }
    );
  }
}
