/**
 * Rent_A_Basa - Record Off-Chain Payment Route Handler
 * File: src/app/api/v1/payments/[id]/record/route.ts
 *
 * Description:
 *   Handles POST /api/v1/payments/[id]/record for tenants to submit off-chain
 *   rent payment proof (bKash/Nagad/Bank/Cash transaction reference & receipt).
 *
 * Rules:
 *   - Hard Rule 1 (No money movement): Records and evidence only.
 *   - Only the tenant can record a rent payment.
 *
 * Follows naming convention: foldername.filename.extension
 */

import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/server/lib/lib.auth";
import { extractClientIp } from "@/server/lib/lib.rate-limiter";
import { isValidUuid } from "@/server/validators/validators.common";
import { recordOffChainPayment } from "@/server/services/services.payment";
import { recordPaymentInputSchema } from "@/server/validators/validators.payment";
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
 * Handles POST /api/v1/payments/[id]/record
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await authenticateRequest(req);
    if (!authUser) {
      return apiUnauthorized("Authentication required to record rent payment");
    }

    const { id: paymentId } = await params;
    if (!paymentId || !isValidUuid(paymentId)) {
      return apiBadRequest("Valid Payment UUID parameter is required");
    }

    const body = await req.json().catch(() => null);
    if (!body) {
      return apiBadRequest("Request body is required");
    }

    const validationResult = recordPaymentInputSchema.safeParse(body);
    if (!validationResult.success) {
      return apiValidationError(validationResult.error, "Invalid payment submission payload");
    }

    const ipAddress = extractClientIp(req).slice(0, 45);
    const userAgent = req.headers.get("user-agent") || undefined;

    const updatedPayment = await recordOffChainPayment(
      authUser.userId,
      paymentId,
      validationResult.data,
      { ipAddress, userAgent }
    );

    return NextResponse.json(
      {
        success: true,
        data: {
          payment: updatedPayment,
        },
      },
      { status: 200 }
    );
  } catch (error: any) {
    if (error.name === "ZodError") {
      return apiValidationError(error, "Invalid payment submission payload");
    }

    if (error.message?.includes("Unauthorized")) {
      return apiForbidden(error.message);
    }

    if (error.message?.includes("not found")) {
      return apiNotFound(error.message);
    }

    if (
      error.message?.includes("already confirmed") ||
      error.message?.includes("already pending confirmation")
    ) {
      return apiError(error.message, 409, "CONFLICT");
    }

    console.error("[POST /api/v1/payments/[id]/record] Error:", error);
    return apiInternalError(error, "Failed to record payment");
  }
}
