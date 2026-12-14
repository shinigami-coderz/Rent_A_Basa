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
import { isValidUuid } from "@/server/validators/validators.common";
import * as agreementRepo from "@/server/db/repositories/repositories.agreement";
import { generateAgreementPdf } from "@/server/lib/lib.pdf";
import {
  apiBadRequest,
  apiForbidden,
  apiInternalError,
  apiNotFound,
  apiUnauthorized,
} from "@/server/lib/lib.response";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await authenticateRequest(req);
    if (!auth) {
      return apiUnauthorized("Authentication required to export agreement PDF");
    }

    const { id } = await params;
    if (!id || !isValidUuid(id)) {
      return apiBadRequest("Valid Agreement UUID is required");
    }
    const agreement = await agreementRepo.findAgreementById(id);

    if (!agreement) {
      return apiNotFound("Agreement not found");
    }

    // Verify authorization
    const isParticipant =
      agreement.landlord_id === auth.userId ||
      agreement.tenant_id === auth.userId ||
      auth.role === "admin";

    if (!isParticipant) {
      return apiForbidden("Forbidden: You are not a party to this agreement");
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
    return apiInternalError(error, "Internal server error generating agreement PDF");
  }
}
