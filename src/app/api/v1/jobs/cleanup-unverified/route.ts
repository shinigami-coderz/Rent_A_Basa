/**
 * Rent_A_Basa - Daily Unverified Account Cleanup Trigger Endpoint
 * File: src/app/api/v1/jobs/cleanup-unverified/route.ts
 *
 * Endpoint: POST /api/v1/jobs/cleanup-unverified
 * Deletes unverified email accounts older than the configured retention period (default 24h).
 * Protected by CRON_SECRET bearer token or Admin JWT authentication.
 */

import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/server/lib/lib.auth";
import { env } from "@/server/config/config.env";
import { purgeUnverifiedAccounts } from "@/server/services/services.auth";
import {
  apiInternalError,
  apiUnauthorized,
} from "@/server/lib/lib.response";

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get("authorization");
    let isAuthorized = false;

    const cronSecret = env.CRON_SECRET || env.JWT_ACCESS_SECRET;
    if (authHeader === `Bearer ${cronSecret}`) {
      isAuthorized = true;
    }

    if (!isAuthorized) {
      const auth = await authenticateRequest(req);
      if (auth && auth.role === "admin") {
        isAuthorized = true;
      }
    }

    if (!isAuthorized) {
      return apiUnauthorized("Unauthorized. Valid cron secret or admin privileges required.");
    }

    const { searchParams } = new URL(req.url);
    const retentionParam = searchParams.get("retentionHours");
    const parsedRetention =
      retentionParam !== null && !Number.isNaN(Number(retentionParam))
        ? Math.max(0, Math.floor(Number(retentionParam)))
        : env.UNVERIFIED_ACCOUNT_RETENTION_HOURS;

    const result = await purgeUnverifiedAccounts(parsedRetention);

    return NextResponse.json(
      {
        success: true,
        message: `Purged ${result.deletedCount} unverified account(s) older than ${result.retentionHours} hour(s).`,
        data: result,
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    console.error("[POST /api/v1/jobs/cleanup-unverified] Error:", error);
    return apiInternalError(error, "Failed to run unverified account cleanup");
  }
}
