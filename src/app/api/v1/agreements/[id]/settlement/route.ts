/**
 * Rent_A_Basa - Move-Out Settlement & Deductions Route Handler
 * File: src/app/api/v1/agreements/[id]/settlement/route.ts
 *
 * Description:
 *   Handles:
 *     - GET: Retrieves current deduction proposal and final settlement (if generated).
 *     - POST: Landlord submits a move-out deduction proposal with itemized damage claims.
 *
 * Rules:
 *   - Hard Rule 1 (No money movement): Evidence and accounting only.
 *   - Only agreement participants can view settlements.
 *   - Only the landlord can propose move-out deductions.
 *
 * Follows naming convention: foldername.filename.extension
 */

import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/server/lib/lib.auth";
import { extractClientIp } from "@/server/lib/lib.rate-limiter";
import { isValidUuid } from "@/server/validators/validators.common";
import {
  proposeDeductions,
  getSettlementForAgreement,
  getProposalForAgreement,
} from "@/server/services/services.settlement";
import { createDeductionProposalSchema } from "@/server/validators/validators.settlement";
import {
  apiBadRequest,
  apiError,
  apiForbidden,
  apiInternalError,
  apiNotFound,
  apiUnauthorized,
  apiValidationError,
} from "@/server/lib/lib.response";

/**
 * Handles GET /api/v1/agreements/[id]/settlement
 * Returns latest deduction proposal and final settlement for the agreement.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await authenticateRequest(req);
    if (!authUser) {
      return apiUnauthorized("Authentication required to view settlement records");
    }

    const { id: agreementId } = await params;
    if (!agreementId || !isValidUuid(agreementId)) {
      return apiBadRequest("Valid Agreement UUID parameter is required");
    }

    const proposal = await getProposalForAgreement(
      authUser.userId,
      agreementId
    );
    const settlement = await getSettlementForAgreement(
      authUser.userId,
      agreementId
    );

    return NextResponse.json(
      {
        success: true,
        data: {
          agreementId,
          proposal,
          settlement,
        },
      },
      { status: 200 }
    );
  } catch (error: any) {
    if (error.message?.includes("Unauthorized")) {
      return apiForbidden(error.message);
    }

    if (error.message?.includes("not found")) {
      return apiNotFound(error.message);
    }

    console.error("[GET /api/v1/agreements/[id]/settlement] Error:", error);
    return apiInternalError(error, "Failed to retrieve settlement records");
  }
}

/**
 * Handles POST /api/v1/agreements/[id]/settlement
 * Landlord proposes itemized move-out deductions.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await authenticateRequest(req);
    if (!authUser) {
      return apiUnauthorized("Authentication required to propose move-out deductions");
    }

    const { id: agreementId } = await params;
    if (!agreementId || !isValidUuid(agreementId)) {
      return apiBadRequest("Valid Agreement UUID parameter is required");
    }

    const body = await req.json().catch(() => null);
    if (!body) {
      return apiBadRequest("Request body is required");
    }

    const validationResult = createDeductionProposalSchema.safeParse(body);
    if (!validationResult.success) {
      return apiValidationError(validationResult.error, "Invalid deduction proposal payload");
    }

    const ipAddress = extractClientIp(req).slice(0, 45);
    const userAgent = req.headers.get("user-agent") || undefined;

    const createdProposal = await proposeDeductions(
      authUser.userId,
      agreementId,
      validationResult.data,
      { ipAddress, userAgent }
    );

    return NextResponse.json(
      {
        success: true,
        data: {
          proposal: createdProposal,
        },
      },
      { status: 201 }
    );
  } catch (error: any) {
    if (error.name === "ZodError") {
      return apiValidationError(error, "Invalid deduction proposal payload");
    }

    if (error.message?.includes("Unauthorized")) {
      return apiForbidden(error.message);
    }

    if (error.message?.includes("cannot exceed the security deposit")) {
      return apiError(error.message, 400, "DEPOSIT_EXCEEDED");
    }

    if (error.message?.includes("must be locked") || error.message?.includes("already settled")) {
      return apiError(error.message, 409, "CONFLICT");
    }

    if (error.message?.includes("not found")) {
      return apiNotFound(error.message);
    }

    console.error("[POST /api/v1/agreements/[id]/settlement] Error:", error);
    return apiInternalError(error, "Failed to submit deduction proposal");
  }
}
