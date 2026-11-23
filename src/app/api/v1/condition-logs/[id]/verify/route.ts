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
import {
  apiBadRequest,
  apiInternalError,
  apiNotFound,
} from "@/server/lib/lib.response";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!id) {
      return apiBadRequest("Condition log ID is required");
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
      return apiNotFound(error.message);
    }

    console.error("[GET /api/v1/condition-logs/[id]/verify] Error:", error);
    return apiInternalError(error, "Failed to verify condition log integrity");
  }
}
