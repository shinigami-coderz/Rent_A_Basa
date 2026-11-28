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
import { authenticateRequest } from "@/server/lib/lib.auth";
import { isValidUuid } from "@/server/validators/validators.common";
import { findConditionLogById } from "@/server/db/repositories/repositories.condition";
import { findAgreementById } from "@/server/db/repositories/repositories.agreement";
import { verifyConditionLogIntegrity } from "@/server/services/services.condition";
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
      return apiUnauthorized("Authentication required to verify condition log integrity");
    }

    const { id } = await params;
    if (!id || !isValidUuid(id)) {
      return apiBadRequest("Valid Condition log UUID is required");
    }

    const log = await findConditionLogById(id);
    if (!log) {
      return apiNotFound(`Condition log with ID '${id}' not found`);
    }

    const agreement = await findAgreementById(log.agreement_id);
    if (
      !agreement ||
      (authUser.role !== "admin" &&
        authUser.userId !== agreement.landlord_id &&
        authUser.userId !== agreement.tenant_id)
    ) {
      return apiForbidden("Forbidden: Only agreement participants or admins can verify condition log integrity");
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
