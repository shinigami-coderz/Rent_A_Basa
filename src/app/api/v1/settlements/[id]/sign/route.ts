/**
 * Rent_A_Basa - Sign Settlement Statement Route Handler
 * File: src/app/api/v1/settlements/[id]/sign/route.ts
 *
 * Description:
 *   Handles POST /api/v1/settlements/[id]/sign for landlords and tenants
 *   to sign off on the final deposit settlement balance.
 *
 * Follows naming convention: foldername.filename.extension
 */

import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/server/lib/lib.auth";
import { extractClientIp } from "@/server/lib/lib.rate-limiter";
import { isValidUuid } from "@/server/validators/validators.common";
import { signSettlementStatement } from "@/server/services/services.settlement";
import {
  apiBadRequest,
  apiError,
  apiForbidden,
  apiInternalError,
  apiNotFound,
  apiUnauthorized,
} from "@/server/lib/lib.response";

/**
 * Handles POST /api/v1/settlements/[id]/sign
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await authenticateRequest(req);
    if (!authUser) {
      return apiUnauthorized("Authentication required to sign settlement statement");
    }

    const { id: settlementId } = await params;
    if (!settlementId || !isValidUuid(settlementId)) {
      return apiBadRequest("Valid Settlement UUID parameter is required");
    }

    const ipAddress = extractClientIp(req).slice(0, 45);

    const signedSettlement = await signSettlementStatement(
      authUser.userId,
      settlementId,
      { ipAddress }
    );

    return NextResponse.json(
      {
        success: true,
        data: {
          settlement: signedSettlement,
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

    if (error.message?.includes("already finalized")) {
      return apiError(error.message, 409, "CONFLICT");
    }

    console.error("[POST /api/v1/settlements/[id]/sign] Error:", error);
    return apiInternalError(error, "Failed to sign settlement statement");
  }
}
