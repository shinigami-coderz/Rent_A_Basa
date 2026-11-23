/**
 * Rent_A_Basa - Review Revocation Endpoint (Admin Moderation)
 * File: src/app/api/v1/reviews/[id]/revoke/route.ts
 *
 * Description:
 *   Handles POST /api/v1/reviews/[id]/revoke for platform administrators
 *   to revoke defamatory or abusive reviews (Decision D24).
 *
 * Follows naming convention: foldername.filename.extension
 */

import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/server/lib/lib.auth";
import { moderateRevokeReview } from "@/server/services/services.review";
import { revokeReviewSchema } from "@/server/validators/validators.review";

/**
 * Handles POST /api/v1/reviews/[id]/revoke
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await authenticateRequest(req);
    if (!authUser) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "UNAUTHORIZED",
            message: "Authentication required to revoke reviews",
          },
        },
        { status: 401 }
      );
    }

    const { id: reviewId } = await params;
    if (!reviewId) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "BAD_REQUEST",
            message: "Review ID parameter is required",
          },
        },
        { status: 400 }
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

    const validatedInput = revokeReviewSchema.parse(body);

    const ipAddress =
      req.headers.get("x-forwarded-for") ||
      req.headers.get("x-real-ip") ||
      undefined;

    const revokedReview = await moderateRevokeReview(
      authUser.userId,
      reviewId,
      validatedInput,
      { ipAddress }
    );

    return NextResponse.json(
      {
        success: true,
        data: {
          review: revokedReview,
        },
      },
      { status: 200 }
    );
  } catch (error: any) {
    if (error.name === "ZodError") {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Invalid revocation payload",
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

    console.error("[POST /api/v1/reviews/[id]/revoke] Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: error.message || "Failed to revoke review",
        },
      },
      { status: 500 }
    );
  }
}
