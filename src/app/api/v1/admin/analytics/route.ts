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

export async function GET(req: NextRequest) {
  try {
    const auth = await authenticateRequest(req);
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (auth.role !== "admin") {
      return NextResponse.json(
        { error: "Forbidden: Administrator privileges required" },
        { status: 403 }
      );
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
    return NextResponse.json(
      { error: error?.message || "Internal server error" },
      { status: 500 }
    );
  }
}
