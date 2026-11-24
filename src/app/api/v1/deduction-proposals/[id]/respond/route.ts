/**
 * Rent_A_Basa - Tenant Respond to Deduction Claims Route Handler
 * File: src/app/api/v1/deduction-proposals/[id]/respond/route.ts
 *
 * Description:
 *   Handles POST /api/v1/deduction-proposals/[id]/respond for tenants
 *   to accept or dispute proposed damage deductions with counter-evidence.
 *
 * Follows naming convention: foldername.filename.extension
 */

import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/server/lib/lib.auth";
import { respondToDeductions } from "@/server/services/services.settlement";
import { respondDeductionProposalSchema } from "@/server/validators/validators.settlement";
import {
  apiBadRequest,
  apiForbidden,
  apiInternalError,
  apiNotFound,
  apiUnauthorized,
  apiValidationError,
} from "@/server/lib/lib.response";

/**
 * Handles POST /api/v1/deduction-proposals/[id]/respond
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await authenticateRequest(req);
    if (!authUser) {
      return apiUnauthorized("Authentication required to respond to deductions");
    }

    const { id: proposalId } = await params;
    if (!proposalId) {
      return apiBadRequest("Proposal ID parameter is required");
    }

    const body = await req.json().catch(() => null);
    if (!body) {
      return apiBadRequest("Request body is required");
    }

    const validationResult = respondDeductionProposalSchema.safeParse(body);
    if (!validationResult.success) {
      return apiValidationError(validationResult.error, "Invalid response payload");
    }

    const ipAddress =
      req.headers.get("x-forwarded-for") ||
      req.headers.get("x-real-ip") ||
      undefined;

    const updatedProposal = await respondToDeductions(
      authUser.userId,
      proposalId,
      validationResult.data,
      { ipAddress }
    );

    return NextResponse.json(
      {
        success: true,
        data: {
          proposal: updatedProposal,
        },
      },
      { status: 200 }
    );
  } catch (error: any) {
    if (error.name === "ZodError") {
      return apiValidationError(error, "Invalid response payload");
    }

    if (error.message?.includes("Unauthorized")) {
      return apiForbidden(error.message);
    }

    if (error.message?.includes("not found")) {
      return apiNotFound(error.message);
    }

    console.error(
      "[POST /api/v1/deduction-proposals/[id]/respond] Error:",
      error
    );
    return apiInternalError(error, "Failed to submit tenant response");
  }
}
