/**
 * Rent_A_Basa - Single Settlement Record Route Handler
 * File: src/app/api/v1/settlements/[id]/route.ts
 *
 * Description:
 *   Handles GET /api/v1/settlements/[id] to retrieve complete settlement details
 *   including proposal items and parties.
 *
 * Follows naming convention: foldername.filename.extension
 */

import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/server/lib/lib.auth";
import { isValidUuid } from "@/server/validators/validators.common";
import { findSettlementById } from "@/server/db/repositories/repositories.settlement";
import {
  apiBadRequest,
  apiForbidden,
  apiInternalError,
  apiNotFound,
  apiUnauthorized,
} from "@/server/lib/lib.response";

/**
 * Handles GET /api/v1/settlements/[id]
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await authenticateRequest(req);
    if (!authUser) {
      return apiUnauthorized("Authentication required to view settlement details");
    }

    const { id: settlementId } = await params;
    if (!settlementId || !isValidUuid(settlementId)) {
      return apiBadRequest("Valid Settlement UUID parameter is required");
    }

    const settlement = await findSettlementById(settlementId);
    if (!settlement) {
      return apiNotFound(`Settlement with ID '${settlementId}' not found`);
    }

    if (
      authUser.userId !== settlement.landlord_id &&
      authUser.userId !== settlement.tenant_id
    ) {
      return apiForbidden("Unauthorized: Only agreement participants can view this settlement");
    }

    return NextResponse.json(
      {
        success: true,
        data: {
          settlement,
        },
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("[GET /api/v1/settlements/[id]] Error:", error);
    return apiInternalError(error, "Failed to retrieve settlement details");
  }
}
