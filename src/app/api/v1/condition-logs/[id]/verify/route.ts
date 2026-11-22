/**
 * Rent_A_Basa - Condition Log Tamper-Evidence Verification Endpoint
 * File: src/app/api/v1/condition-logs/[id]/verify/route.ts
 *
 * Endpoint: GET /api/v1/condition-logs/[id]/verify
 *
 * Publicly re-computes the canonical RFC 8785 hash across all stored area photos and
 * condition ratings, asserting off-chain evidence integrity (Hard Rule 9).
 */

import { NextRequest, NextResponse } from "next/server";
import { verifyConditionLogIntegrity } from "@/server/services/services.condition";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!id) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "BAD_REQUEST",
            message: "Condition log ID is required",
          },
        },
        { status: 400 }
      );
    }

    const verificationResult = await verifyConditionLogIntegrity(id);

    return NextResponse.json(
      {
        success: true,
        data: verificationResult,
      },
      { status: 200 }
    );
  } catch (error: any) {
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

    console.error("[GET /api/v1/condition-logs/[id]/verify] Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: error.message || "Failed to verify condition log integrity",
        },
      },
      { status: 500 }
    );
  }
}
