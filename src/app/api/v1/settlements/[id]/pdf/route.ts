/**
 * Rent_A_Basa - Deposit Settlement PDF Export Endpoint
 * File: src/app/api/v1/settlements/[id]/pdf/route.ts
 *
 * Description:
 *   Generates and streams an official PDF document of a finalized deposit
 *   deduction and settlement statement with itemized damages, refund math,
 *   signatures, canonical settlement hash, and mandatory legal disclaimers.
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
import * as settlementRepo from "@/server/db/repositories/repositories.settlement";
import { generateSettlementPdf } from "@/server/lib/lib.pdf";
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
      return apiUnauthorized("Authentication required to export settlement PDF");
    }

    const { id } = await params;
    if (!id || !isValidUuid(id)) {
      return apiBadRequest("Valid Settlement UUID is required");
    }
    const settlement = await settlementRepo.findSettlementById(id);

    if (!settlement) {
      return apiNotFound("Settlement statement not found");
    }

    // Verify authorization
    const isParticipant =
      settlement.landlord_id === auth.userId ||
      settlement.tenant_id === auth.userId ||
      auth.role === "admin";

    if (!isParticipant) {
      return apiForbidden("Forbidden: You are not a party to this settlement");
    }

    const pdfBuffer = await generateSettlementPdf(settlement);

    return new NextResponse(Buffer.from(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="settlement-${settlement.id.slice(0, 8)}.pdf"`,
        "Cache-Control": "private, no-cache, no-store, must-revalidate",
      },
    });
  } catch (error: any) {
    console.error("[Settlement PDF Export Error]", error);
    return apiInternalError(error, "Internal server error generating settlement PDF");
  }
}
