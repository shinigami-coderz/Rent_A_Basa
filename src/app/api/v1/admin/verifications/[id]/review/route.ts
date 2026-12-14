/**
 * Rent_A_Basa - Admin Verification Review Endpoint
 * File: src/app/api/v1/admin/verifications/[id]/review/route.ts
 *
 * Endpoint: POST /api/v1/admin/verifications/[id]/review
 * Admin-only endpoint to approve or reject a user's NID verification submission.
 *
 * Follows naming convention: foldername.filename.extension
 */

import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/server/lib/lib.auth";
import { isValidUuid } from "@/server/validators/validators.common";
import { reviewNidVerification } from "@/server/services/services.auth";
import { reviewVerificationSchema } from "@/server/validators/validators.auth";
import {
  apiBadRequest,
  apiUnauthorized,
  apiForbidden,
  apiValidationError,
  apiInternalError,
  apiNotFound,
  apiConflict,
} from "@/server/lib/lib.response";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await authenticateRequest(req);
    if (!authUser) {
      return apiUnauthorized("Authentication required to review verifications");
    }

    if (authUser.role !== "admin") {
      return apiForbidden("Administrator role required to review verifications");
    }

    const { id } = await params;
    if (!id || !isValidUuid(id)) {
      return apiBadRequest("Valid Verification request UUID is required in URL path");
    }

    const body = await req.json().catch(() => null);
    if (!body) {
      return apiBadRequest("Request body must be valid JSON");
    }

    const validation = reviewVerificationSchema.safeParse(body);
    if (!validation.success) {
      return apiValidationError(validation.error, "Invalid review payload");
    }

    const result = await reviewNidVerification(
      authUser.userId,
      id,
      validation.data
    );

    return NextResponse.json(
      {
        success: true,
        message: result.message,
        data: {
          request: result.request,
        },
      },
      { status: 200 }
    );
  } catch (error: any) {
    if (error.message?.includes("not found")) {
      return apiNotFound(error.message);
    }
    if (error.message?.includes("already been reviewed")) {
      return apiConflict(error.message);
    }
    if (error.message?.includes("Unauthorized")) {
      return apiForbidden(error.message);
    }
    console.error("[POST /api/v1/admin/verifications/[id]/review] Error:", error);
    return apiInternalError(error, "Failed to review verification submission");
  }
}
