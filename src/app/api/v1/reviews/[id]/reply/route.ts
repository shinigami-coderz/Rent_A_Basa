/**
 * Rent_A_Basa - Right of Reply Endpoint
 * File: src/app/api/v1/reviews/[id]/reply/route.ts
 *
 * Description:
 *   Handles POST /api/v1/reviews/[id]/reply for the evaluated target party
 *   to submit an official Right of Reply (Decision D24).
 *
 * Follows naming convention: foldername.filename.extension
 */

import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/server/lib/lib.auth";
import { extractClientIp } from "@/server/lib/lib.rate-limiter";
import { isValidUuid } from "@/server/validators/validators.common";
import { submitRightOfReply } from "@/server/services/services.review";
import { replyReviewSchema } from "@/server/validators/validators.review";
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
 * Handles POST /api/v1/reviews/[id]/reply
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await authenticateRequest(req);
    if (!authUser) {
      return apiUnauthorized("Authentication required to submit Right of Reply");
    }

    const { id: reviewId } = await params;
    if (!reviewId || !isValidUuid(reviewId)) {
      return apiBadRequest("Valid Review UUID parameter is required");
    }

    const body = await req.json().catch(() => null);
    if (!body) {
      return apiBadRequest("Request body is required");
    }

    const validationResult = replyReviewSchema.safeParse(body);
    if (!validationResult.success) {
      return apiValidationError(validationResult.error, "Invalid reply payload");
    }

    const ipAddress = extractClientIp(req).slice(0, 45);

    const updatedReview = await submitRightOfReply(
      authUser.userId,
      reviewId,
      validationResult.data,
      { ipAddress }
    );

    return NextResponse.json(
      {
        success: true,
        data: {
          review: updatedReview,
        },
      },
      { status: 200 }
    );
  } catch (error: any) {
    if (error.name === "ZodError") {
      return apiValidationError(error, "Invalid reply payload");
    }

    if (error.message?.includes("Unauthorized")) {
      return apiForbidden(error.message);
    }

    if (error.message?.includes("already been submitted")) {
      return apiError(error.message, 409, "CONFLICT");
    }

    if (error.message?.includes("not found")) {
      return apiNotFound(error.message);
    }

    console.error("[POST /api/v1/reviews/[id]/reply] Error:", error);
    return apiInternalError(error, "Failed to submit Right of Reply");
  }
}
