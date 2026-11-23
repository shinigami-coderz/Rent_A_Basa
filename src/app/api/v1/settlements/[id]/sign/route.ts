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
import { signSettlementStatement } from "@/server/services/services.settlement";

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
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "UNAUTHORIZED",
            message: "Authentication required to sign settlement statement",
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

    const ipAddress =
      req.headers.get("x-forwarded-for") ||
      req.headers.get("x-real-ip") ||
      undefined;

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
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "FORBIDDEN",
            message: error.message,
          },
        },
        { status: 403 }
      );
    }

    if (error.message?.includes("not found")) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "NOT_FOUND",
            message: error.message,
          },
        },
        { status: 404 }
      );
    }

    if (error.message?.includes("already finalized")) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "CONFLICT",
            message: error.message,
          },
        },
        { status: 409 }
      );
    }

    console.error("[POST /api/v1/settlements/[id]/sign] Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: error.message || "Failed to sign settlement statement",
        },
      },
      { status: 500 }
    );
  }
}
