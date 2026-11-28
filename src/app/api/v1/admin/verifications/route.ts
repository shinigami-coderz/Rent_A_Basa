/**
 * Rent_A_Basa - Admin Verification Requests List Endpoint
 * File: src/app/api/v1/admin/verifications/route.ts
 *
 * Endpoint: GET /api/v1/admin/verifications
 * Admin-only endpoint to list and filter verification requests.
 *
 * Follows naming convention: foldername.filename.extension
 */

import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/server/lib/lib.auth";
import { listVerificationRequests } from "@/server/services/services.auth";
import {
  apiUnauthorized,
  apiForbidden,
  apiInternalError,
} from "@/server/lib/lib.response";

export async function GET(req: NextRequest) {
  try {
    const authUser = await authenticateRequest(req);
    if (!authUser) {
      return apiUnauthorized("Authentication required to view verification requests");
    }

    if (authUser.role !== "admin") {
      return apiForbidden("Administrator role required to access verification queue");
    }

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status") || undefined;
    const rawLimit = parseInt(searchParams.get("limit") || "20", 10);
    const rawOffset = parseInt(searchParams.get("offset") || "0", 10);
    const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(rawLimit, 1), 100) : 20;
    const offset = Number.isFinite(rawOffset) ? Math.max(rawOffset, 0) : 0;

    const result = await listVerificationRequests(status, limit, offset);

    return NextResponse.json(
      {
        success: true,
        message: "Verification requests retrieved successfully",
        data: result,
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("[GET /api/v1/admin/verifications] Error:", error);
    return apiInternalError(error, "Failed to retrieve verification requests");
  }
}
