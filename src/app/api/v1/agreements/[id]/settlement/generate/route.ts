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
import { generateSettlementStatement } from "@/server/services/services.settlement";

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
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "UNAUTHORIZED",
            message: "Authentication required to generate settlement statement",
          },
        },
        { status: 401 }
      );
    }

    const { id: agreementId } = await params;
    if (!agreementId) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "BAD_REQUEST",
            message: "Agreement ID parameter is required",
          },
        },
        { status: 400 }
      );
    }

    const ipAddress =
      req.headers.get("x-forwarded-for") ||
      req.headers.get("x-real-ip") ||
      undefined;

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

    if (error.message?.includes("balance invariant violated")) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "INVARIANT_VIOLATION",
            message: error.message,
          },
        },
        { status: 400 }
      );
    }

    console.error(
      "[POST /api/v1/agreements/[id]/settlement/generate] Error:",
      error
    );
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: error.message || "Failed to generate settlement statement",
        },
      },
      { status: 500 }
    );
  }
}
