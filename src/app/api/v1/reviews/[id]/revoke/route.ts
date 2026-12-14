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
import { extractClientIp } from "@/server/lib/lib.rate-limiter";
import { isValidUuid } from "@/server/validators/validators.common";
import { moderateRevokeReview } from "@/server/services/services.review";
import { revokeReviewSchema } from "@/server/validators/validators.review";
import {
  apiBadRequest,
  apiForbidden,
  apiInternalError,
  apiNotFound,
  apiUnauthorized,
  apiValidationError,
} from "@/server/lib/lib.response";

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
      return apiUnauthorized("Authentication required to revoke reviews");
    }

    const { id: reviewId } = await params;
    if (!reviewId || !isValidUuid(reviewId)) {
      return apiBadRequest("Valid Review UUID parameter is required");
    }

    const body = await req.json().catch(() => null);
    if (!body) {
      return apiBadRequest("Request body is required");
    }

    const validationResult = revokeReviewSchema.safeParse(body);
    if (!validationResult.success) {
      return apiValidationError(validationResult.error, "Invalid revocation payload");
    }

    const ipAddress = extractClientIp(req).slice(0, 45);

    const revokedReview = await moderateRevokeReview(
      authUser.userId,
      reviewId,
      validationResult.data,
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
      return apiValidationError(error, "Invalid revocation payload");
    }

    if (error.message?.includes("Unauthorized")) {
      return apiForbidden(error.message);
    }

    if (error.message?.includes("not found")) {
      return apiNotFound(error.message);
    }

    console.error("[POST /api/v1/reviews/[id]/revoke] Error:", error);
    return apiInternalError(error, "Failed to revoke review");
  }
}
