/**
 * Rent_A_Basa - National ID (NID) Verification Submission Endpoint
 * File: src/app/api/v1/auth/verify-nid/route.ts
 *
 * Endpoint: POST /api/v1/auth/verify-nid
 * Authenticated endpoint for users to submit NID document proof for admin review.
 *
 * Follows naming convention: foldername.filename.extension
 */

import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/server/lib/lib.auth";
import { submitNidVerification } from "@/server/services/services.auth";
import { verifyNidSchema } from "@/server/validators/validators.auth";
import {
  apiBadRequest,
  apiUnauthorized,
  apiValidationError,
  apiInternalError,
  apiConflict,
} from "@/server/lib/lib.response";

export async function POST(req: NextRequest) {
  try {
    const authUser = await authenticateRequest(req);
    if (!authUser) {
      return apiUnauthorized("Authentication required to submit NID verification");
    }

    const body = await req.json().catch(() => null);
    if (!body) {
      return apiBadRequest("Request body must be valid JSON");
    }

    const validation = verifyNidSchema.safeParse(body);
    if (!validation.success) {
      return apiValidationError(validation.error, "NID verification details are invalid");
    }

    const result = await submitNidVerification(authUser.userId, validation.data);

    return NextResponse.json(
      {
        success: true,
        message: result.message,
        data: {
          requestId: result.requestId,
          status: result.status,
        },
      },
      { status: 201 }
    );
  } catch (error: any) {
    if (
      error.message?.includes("already verified") ||
      error.message?.includes("already been verified") ||
      error.message?.includes("pending administrative review")
    ) {
      return apiConflict(error.message);
    }
    console.error("[POST /api/v1/auth/verify-nid] Error:", error);
    return apiInternalError(error, "Failed to submit NID verification documents");
  }
}
