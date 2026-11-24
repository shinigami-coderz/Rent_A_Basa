/**
 * Rent_A_Basa - Admin System Analytics & Health Endpoint
 * File: src/app/api/v1/admin/analytics/route.ts
 *
 * Description:
 *   Retrieves platform-wide aggregated metrics (users, listings, agreements,
 *   recorded payments, move-out settlements, review scores, and background job queue health).
 *
 * Security:
 *   - Strictly restricted to authenticated Administrators (role: 'admin').
 *
 * Follows naming convention: foldername.filename.extension
 */

import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/server/lib/lib.auth";
import * as auditRepo from "@/server/db/repositories/repositories.audit";
import {
  apiForbidden,
  apiInternalError,
  apiUnauthorized,
} from "@/server/lib/lib.response";

export async function GET(req: NextRequest) {
  try {
    const auth = await authenticateRequest(req);
    if (!auth) {
      return apiUnauthorized("Authentication required to view analytics");
    }

    if (auth.role !== "admin") {
      return apiForbidden("Forbidden: Administrator privileges required");
    }

    const analytics = await auditRepo.getSystemAnalytics();

    return NextResponse.json(
      {
        timestamp: new Date().toISOString(),
        analytics,
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("[Admin Analytics GET Error]", error);
    return apiInternalError(error, "Internal server error");
  }
}
