/**
 * Rent_A_Basa - Generate Settlement Statement Route Handler
 * File: src/app/api/v1/agreements/[id]/settlement/generate/route.ts
 *
 * Description:
 *   Handles POST /api/v1/agreements/[id]/settlement/generate to calculate
 *   final financial balances (deposit = deductions + refund) and compute
 *   the RFC 8785 canonical hash.
 *
 * Follows naming convention: foldername.filename.extension
 */

import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/server/lib/lib.auth";
import { extractClientIp } from "@/server/lib/lib.rate-limiter";
import { isValidUuid } from "@/server/validators/validators.common";
import { generateSettlementStatement } from "@/server/services/services.settlement";
import {
  apiBadRequest,
  apiError,
  apiForbidden,
  apiInternalError,
  apiNotFound,
  apiUnauthorized,
} from "@/server/lib/lib.response";

/**
 * Handles POST /api/v1/agreements/[id]/settlement/generate
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await authenticateRequest(req);
    if (!authUser) {
      return apiUnauthorized("Authentication required to generate settlement statement");
    }

    const { id: agreementId } = await params;
    if (!agreementId || !isValidUuid(agreementId)) {
      return apiBadRequest("Valid Agreement UUID parameter is required");
    }

    const ipAddress = extractClientIp(req).slice(0, 45);

    const settlement = await generateSettlementStatement(
      authUser.userId,
      agreementId,
      { ipAddress }
    );

    return NextResponse.json(
      {
        success: true,
        data: {
          settlement,
        },
      },
      { status: 201 }
    );
  } catch (error: any) {
    if (error.message?.includes("Unauthorized")) {
      return apiForbidden(error.message);
    }

    if (error.message?.includes("not found")) {
      return apiNotFound(error.message);
    }

    if (error.message?.includes("balance invariant violated")) {
      return apiError(error.message, 400, "INVARIANT_VIOLATION");
    }

    console.error(
      "[POST /api/v1/agreements/[id]/settlement/generate] Error:",
      error
    );
    return apiInternalError(error, "Failed to generate settlement statement");
  }
}
