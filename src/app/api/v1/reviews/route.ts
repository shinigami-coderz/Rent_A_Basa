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
import {
  submitTenancyReview,
  getReviewsForUser,
} from "@/server/services/services.review";
import { createReviewSchema } from "@/server/validators/validators.review";

/**
 * Handles GET /api/v1/reviews?targetId=UUID&limit=20&offset=0
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const targetId = searchParams.get("targetId");

    if (!targetId) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "BAD_REQUEST",
            message: "Query parameter 'targetId' is required",
          },
        },
        { status: 400 }
      );
    }

    const limit = parseInt(searchParams.get("limit") || "20", 10);
    const offset = parseInt(searchParams.get("offset") || "0", 10);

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
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: error.message || "Failed to retrieve user reviews",
        },
      },
      { status: 500 }
    );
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
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "UNAUTHORIZED",
            message: "Authentication required to submit a tenancy review",
          },
        },
        { status: 401 }
      );
    }

    const body = await req.json().catch(() => null);
    if (!body) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "BAD_REQUEST",
            message: "Request body is required",
          },
        },
        { status: 400 }
      );
    }

    const validatedInput = createReviewSchema.parse(body);

    const ipAddress =
      req.headers.get("x-forwarded-for") ||
      req.headers.get("x-real-ip") ||
      undefined;
    const userAgent = req.headers.get("user-agent") || undefined;

    const review = await submitTenancyReview(authUser.userId, validatedInput, {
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
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Invalid review payload",
            details: error.errors,
          },
        },
        { status: 422 }
      );
    }

    if (error.message?.includes("Unauthorized")) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "FORBIDDEN",
            message: error.message,
          },
        },
        { status: 403 }
      );
    }

    if (error.message?.includes("already submitted a review")) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "ALREADY_REVIEWED",
            message: error.message,
          },
        },
        { status: 409 }
      );
    }

    if (error.message?.includes("Cannot review an ongoing")) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "TENANCY_NOT_ENDED",
            message: error.message,
          },
        },
        { status: 400 }
      );
    }

    if (error.message?.includes("not found")) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "NOT_FOUND",
            message: error.message,
          },
        },
        { status: 404 }
      );
    }

    console.error("[POST /api/v1/reviews] Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: error.message || "Failed to submit review",
        },
      },
      { status: 500 }
    );
  }
}
