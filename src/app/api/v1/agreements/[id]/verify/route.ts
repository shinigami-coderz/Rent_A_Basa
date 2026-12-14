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
import { authenticateRequest } from "@/server/lib/lib.auth";
import { isValidUuid } from "@/server/validators/validators.common";
import { findAgreementById } from "@/server/db/repositories/repositories.agreement";
import { verifyAgreementIntegrity } from "@/server/services/services.agreement";
import {
  apiBadRequest,
  apiForbidden,
  apiInternalError,
  apiNotFound,
  apiUnauthorized,
} from "@/server/lib/lib.response";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await authenticateRequest(req);
    if (!authUser) {
      return apiUnauthorized("Authentication required to verify agreement integrity");
    }

    const { id } = await params;
    if (!id || !isValidUuid(id)) {
      return apiBadRequest("Valid Agreement UUID is required");
    }

    const agreement = await findAgreementById(id);
    if (!agreement) {
      return apiNotFound(`Agreement with ID '${id}' not found`);
    }

    if (
      authUser.role !== "admin" &&
      authUser.userId !== agreement.landlord_id &&
      authUser.userId !== agreement.tenant_id
    ) {
      return apiForbidden("Forbidden: Only agreement participants or admins can verify integrity");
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
