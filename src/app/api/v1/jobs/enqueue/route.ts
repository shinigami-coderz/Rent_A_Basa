/**
 * Rent_A_Basa - Enqueue Background Job Route Handler
 * File: src/app/api/v1/jobs/enqueue/route.ts
 *
 * Description:
 *   Enqueues an ad-hoc or scheduled background task into the `jobs` queue.
 *
 * Endpoints:
 *   POST /api/v1/jobs/enqueue - Enqueue task
 *
 * Security:
 *   - Admin JWT authentication or valid system token
 */

import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/server/lib/lib.auth";
import { enqueueJobSchema } from "@/server/validators/validators.notification";
import * as jobRepo from "@/server/db/repositories/repositories.job";
import { env } from "@/server/config/config.env";
import {
  apiInternalError,
  apiUnauthorized,
  apiValidationError,
} from "@/server/lib/lib.response";

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get("authorization");
    let isAuthorized = false;

    const cronSecret = process.env.CRON_SECRET || env.JWT_ACCESS_SECRET;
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
      return apiUnauthorized("Unauthorized. Admin privileges or cron secret required.");
    }

    const body = await req.json();
    const parseResult = enqueueJobSchema.safeParse(body);

    if (!parseResult.success) {
      return apiValidationError(parseResult.error, "Validation failed", 400);
    }

    const job = await jobRepo.enqueueJob(parseResult.data);

    return NextResponse.json(
      { message: "Job enqueued successfully", job },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("[Jobs Enqueue POST Error]", error);
    return apiInternalError(error, "Internal server error");
  }
}
