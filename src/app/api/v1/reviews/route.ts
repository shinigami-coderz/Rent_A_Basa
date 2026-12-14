/**
 * Rent_A_Basa - Tenancy Reviews Endpoint
 * File: src/app/api/v1/reviews/route.ts
 *
 * Description:
 *   Handles:
 *     - POST: Submit an evaluation for a concluded tenancy agreement (Decision D23).
 *     - GET: Query reviews and aggregated rating metrics for a target user.
 *
 * Rules:
 *   - Tenancy must be completed or terminated.
 *   - Strictly 1 review per agreement party.
 *
 * Follows naming convention: foldername.filename.extension
 */

import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/server/lib/lib.auth";
import { extractClientIp } from "@/server/lib/lib.rate-limiter";
import { isValidUuid } from "@/server/validators/validators.common";
import {
  submitTenancyReview,
  getReviewsForUser,
} from "@/server/services/services.review";
import { createReviewSchema } from "@/server/validators/validators.review";
import {
  apiBadRequest,
  apiError,
  apiForbidden,
  apiInternalError,
  apiNotFound,
  apiUnauthorized,
  apiValidationError,
} from "@/server/lib/lib.response";

/**
 * Handles GET /api/v1/reviews?targetId=UUID&limit=20&offset=0
 */
export async function GET(req: NextRequest) {
  try {
    const authUser = await authenticateRequest(req);
    if (!authUser) {
      return apiUnauthorized("Authentication required to view user reviews");
    }

    const { searchParams } = new URL(req.url);
    const targetId = searchParams.get("targetId");

    if (!targetId) {
      return apiBadRequest("Query parameter 'targetId' is required");
    }

    if (!isValidUuid(targetId)) {
      return apiBadRequest("Query parameter 'targetId' must be a valid UUID");
    }

    const rawLimit = parseInt(searchParams.get("limit") || "20", 10);
    const rawOffset = parseInt(searchParams.get("offset") || "0", 10);
    const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(rawLimit, 1), 100) : 20;
    const offset = Number.isFinite(rawOffset) ? Math.max(rawOffset, 0) : 0;

    const data = await getReviewsForUser(targetId, { limit, offset });

    return NextResponse.json(
      {
        success: true,
        data,
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("[GET /api/v1/reviews] Error:", error);
    return apiInternalError(error, "Failed to retrieve user reviews");
  }
}

/**
 * Handles POST /api/v1/reviews
 * Submits an evaluation for a completed tenancy.
 */
export async function POST(req: NextRequest) {
  try {
    const authUser = await authenticateRequest(req);
    if (!authUser) {
      return apiUnauthorized("Authentication required to submit a tenancy review");
    }

    const body = await req.json().catch(() => null);
    if (!body) {
      return apiBadRequest("Request body is required");
    }

    const validationResult = createReviewSchema.safeParse(body);
    if (!validationResult.success) {
      return apiValidationError(validationResult.error, "Invalid review payload");
    }

    const ipAddress = extractClientIp(req).slice(0, 45);
    const userAgent = req.headers.get("user-agent") || undefined;

    const review = await submitTenancyReview(authUser.userId, validationResult.data, {
      ipAddress,
      userAgent,
    });

    return NextResponse.json(
      {
        success: true,
        data: {
          review,
        },
      },
      { status: 201 }
    );
  } catch (error: any) {
    if (error.name === "ZodError") {
      return apiValidationError(error, "Invalid review payload");
    }

    if (error.message?.includes("Unauthorized")) {
      return apiForbidden(error.message);
    }

    if (error.message?.includes("already submitted a review")) {
      return apiError(error.message, 409, "ALREADY_REVIEWED");
    }

    if (error.message?.includes("Cannot review an ongoing")) {
      return apiBadRequest(error.message, "TENANCY_NOT_ENDED");
    }

    if (error.message?.includes("not found")) {
      return apiNotFound(error.message);
    }

    console.error("[POST /api/v1/reviews] Error:", error);
    return apiInternalError(error, "Failed to submit review");
  }
}
