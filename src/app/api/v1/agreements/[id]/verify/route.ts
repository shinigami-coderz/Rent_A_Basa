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
      return apiBadRequest("Agreement ID is required");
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
      return apiNotFound(error.message);
    }

    console.error("[GET /api/v1/agreements/[id]/verify] Error:", error);
    return apiInternalError(error, "Failed to verify agreement integrity");
  }
}
