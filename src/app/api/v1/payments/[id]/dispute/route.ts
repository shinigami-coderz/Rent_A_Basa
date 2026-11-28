/**
 * Rent_A_Basa - Dispute Rent Payment Route Handler
 * File: src/app/api/v1/payments/[id]/dispute/route.ts
 *
 * Description:
 *   Handles POST /api/v1/payments/[id]/dispute for landlords to flag a reported
 *   payment as disputed (e.g. invalid transaction ID, amount mismatch, non-receipt).
 *
 * Rules:
 *   - Only the landlord can dispute a reported payment.
 *   - Requires dispute reason.
 *   - Sets status to 'disputed'.
 *
 * Follows naming convention: foldername.filename.extension
 */

import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/server/lib/lib.auth";
import { extractClientIp } from "@/server/lib/lib.rate-limiter";
import { isValidUuid } from "@/server/validators/validators.common";
import { disputeOffChainPayment } from "@/server/services/services.payment";
import { disputePaymentInputSchema } from "@/server/validators/validators.payment";
import {
  apiBadRequest,
  apiForbidden,
  apiInternalError,
  apiNotFound,
  apiUnauthorized,
  apiValidationError,
} from "@/server/lib/lib.response";

/**
 * Handles POST /api/v1/payments/[id]/dispute
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await authenticateRequest(req);
    if (!authUser) {
      return apiUnauthorized("Authentication required to dispute rent payment");
    }

    const { id: paymentId } = await params;
    if (!paymentId || !isValidUuid(paymentId)) {
      return apiBadRequest("Valid Payment UUID parameter is required");
    }

    const body = await req.json().catch(() => null);
    if (!body) {
      return apiBadRequest("Request body with dispute reason is required");
    }

    const validationResult = disputePaymentInputSchema.safeParse(body);
    if (!validationResult.success) {
      return apiValidationError(validationResult.error, "Invalid dispute payload");
    }

    const ipAddress = extractClientIp(req).slice(0, 45);

    const disputedPayment = await disputeOffChainPayment(
      authUser.userId,
      paymentId,
      validationResult.data,
      { ipAddress }
    );

    return NextResponse.json(
      {
        success: true,
        data: {
          payment: disputedPayment,
        },
      },
      { status: 200 }
    );
  } catch (error: any) {
    if (error.name === "ZodError") {
      return apiValidationError(error, "Invalid dispute payload");
    }

    if (error.message?.includes("Unauthorized")) {
      return apiForbidden(error.message);
    }

    if (error.message?.includes("not found")) {
      return apiNotFound(error.message);
    }

    if (error.message?.includes("Cannot dispute")) {
      return apiBadRequest(error.message, "INVALID_STATE");
    }

    console.error("[POST /api/v1/payments/[id]/dispute] Error:", error);
    return apiInternalError(error, "Failed to dispute payment");
  }
}
