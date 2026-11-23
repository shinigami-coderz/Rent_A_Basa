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
import { findSettlementById } from "@/server/db/repositories/repositories.settlement";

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
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "UNAUTHORIZED",
            message: "Authentication required to view settlement details",
          },
        },
        { status: 401 }
      );
    }

    const { id: settlementId } = await params;
    if (!settlementId) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "BAD_REQUEST",
            message: "Settlement ID parameter is required",
          },
        },
        { status: 400 }
      );
    }

    const settlement = await findSettlementById(settlementId);
    if (!settlement) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "NOT_FOUND",
            message: `Settlement with ID '${settlementId}' not found`,
          },
        },
        { status: 404 }
      );
    }

    if (
      authUser.userId !== settlement.landlord_id &&
      authUser.userId !== settlement.tenant_id
    ) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "FORBIDDEN",
            message: "Unauthorized: Only agreement participants can view this settlement",
          },
        },
        { status: 403 }
      );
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
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: error.message || "Failed to retrieve settlement details",
        },
      },
      { status: 500 }
    );
  }
}
