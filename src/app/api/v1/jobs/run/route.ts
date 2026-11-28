/**
 * Rent_A_Basa - Background Job Queue Runner Route Handler
 * File: src/app/api/v1/jobs/run/route.ts
 *
 * Description:
 *   Trigger endpoint for executing queued background tasks (reminders scanning,
 *   email dispatching, payment status checks).
 *   Protected by CRON_SECRET or Admin authentication.
 *
 * Endpoints:
 *   POST /api/v1/jobs/run - Execute background tasks batch
 *
 * Security:
 *   - Verified via `Authorization: Bearer <CRON_SECRET>` or Admin JWT
 */

import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest, verifyCronBearerSecret } from "@/server/lib/lib.auth";
import * as jobService from "@/server/services/services.job";
import {
  apiInternalError,
  apiUnauthorized,
} from "@/server/lib/lib.response";

export async function POST(req: NextRequest) {
  try {
    let isAuthorized = verifyCronBearerSecret(req);

    // Otherwise verify if user is authenticated with admin role
    if (!isAuthorized) {
      const auth = await authenticateRequest(req);
      if (auth && auth.role === "admin") {
        isAuthorized = true;
      }
    }

    if (!isAuthorized) {
      return apiUnauthorized("Unauthorized. Valid cron token or admin privileges required.");
    }

    const { searchParams } = new URL(req.url);
    const parsedBatch = parseInt(searchParams.get("batchSize") || "10", 10);
    const batchSize = Number.isFinite(parsedBatch)
      ? Math.min(Math.max(parsedBatch, 1), 100)
      : 10;
    const workerId = `api-runner-${Date.now()}`;

    const summary = await jobService.processJobQueue(workerId, batchSize);

    return NextResponse.json(
      {
        message: "Job queue processed successfully",
        workerId,
        ...summary,
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("[Jobs Run POST Error]", error);
    return apiInternalError(error, "Internal server error");
  }
}
