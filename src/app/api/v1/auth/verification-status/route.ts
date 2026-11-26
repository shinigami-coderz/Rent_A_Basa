/**
 * Rent_A_Basa - User Verification Status Endpoint
 * File: src/app/api/v1/auth/verification-status/route.ts
 *
 * Endpoint: GET /api/v1/auth/verification-status
 * Authenticated endpoint to inspect current user's email and NID verification status.
 *
 * Follows naming convention: foldername.filename.extension
 */

import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/server/lib/lib.auth";
import { getVerificationStatus } from "@/server/services/services.auth";
import { apiUnauthorized, apiInternalError } from "@/server/lib/lib.response";

export async function GET(req: NextRequest) {
  try {
    const authUser = await authenticateRequest(req);
    if (!authUser) {
      return apiUnauthorized("Authentication required to check verification status");
    }

    const status = await getVerificationStatus(authUser.userId);

    return NextResponse.json(
      {
        success: true,
        message: "Verification status retrieved successfully",
        data: status,
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("[GET /api/v1/auth/verification-status] Error:", error);
    return apiInternalError(error, "Failed to retrieve verification status");
  }
}
