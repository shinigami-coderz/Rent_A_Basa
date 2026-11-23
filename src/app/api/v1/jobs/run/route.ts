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
import { authenticateRequest } from "@/server/lib/lib.auth";
import { env } from "@/server/config/config.env";
import * as jobService from "@/server/services/services.job";

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get("authorization");
    let isAuthorized = false;

    // 1. Check for system CRON_SECRET bearer token
    const cronSecret = process.env.CRON_SECRET || env.JWT_ACCESS_SECRET;
    if (authHeader === `Bearer ${cronSecret}`) {
      isAuthorized = true;
    }

    // 2. Otherwise verify if user is authenticated with admin role
    if (!isAuthorized) {
      const auth = await authenticateRequest(req);
      if (auth && auth.role === "admin") {
        isAuthorized = true;
      }
    }

    if (!isAuthorized) {
      return NextResponse.json(
        { error: "Unauthorized. Valid cron token or admin privileges required." },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(req.url);
    const batchSize = parseInt(searchParams.get("batchSize") || "10", 10);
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
    return NextResponse.json(
      { error: error?.message || "Internal server error" },
      { status: 500 }
    );
  }
}
