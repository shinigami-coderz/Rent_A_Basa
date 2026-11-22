/**
 * Rent_A_Basa - Agreement Tamper-Evidence Verification Endpoint
 * File: src/app/api/v1/agreements/[id]/verify/route.ts
 *
 * Endpoint: GET /api/v1/agreements/[id]/verify
 *
 * Publicly re-computes the RFC 8785 canonical hash from terms_json and compares it
 * against agreement_hash, providing proof of off-chain tamper-evidence (Hard Rule 9).
 */

import { NextRequest, NextResponse } from "next/server";
import { verifyAgreementIntegrity } from "@/server/services/services.agreement";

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
            message: "Agreement ID is required",
          },
        },
        { status: 400 }
      );
    }

    const verificationResult = await verifyAgreementIntegrity(id);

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

    console.error("[GET /api/v1/agreements/[id]/verify] Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: error.message || "Failed to verify agreement integrity",
        },
      },
      { status: 500 }
    );
  }
}
