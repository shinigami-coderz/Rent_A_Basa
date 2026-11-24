/**
 * Rent_A_Basa - Confirm Rent Payment Route Handler
 * File: src/app/api/v1/payments/[id]/confirm/route.ts
 *
 * Description:
 *   Handles POST /api/v1/payments/[id]/confirm for landlords to verify and confirm
 *   receipt of off-chain rent payment.
 *
 * Rules:
 *   - Only the landlord can confirm receipt of a rent payment.
 *   - Counterparty cannot confirm their own payment (landlord confirms tenant's payment).
 *   - Updates status to 'confirmed'.
 *
 * Follows naming convention: foldername.filename.extension
 */

import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/server/lib/lib.auth";
import { confirmOffChainPayment } from "@/server/services/services.payment";
import {
  apiBadRequest,
  apiForbidden,
  apiInternalError,
  apiNotFound,
  apiUnauthorized,
} from "@/server/lib/lib.response";

/**
 * Handles POST /api/v1/payments/[id]/confirm
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await authenticateRequest(req);
    if (!authUser) {
      return apiUnauthorized("Authentication required to confirm rent payment");
    }

    const { id: paymentId } = await params;
    if (!paymentId) {
      return apiBadRequest("Payment ID parameter is required");
    }

    const ipAddress =
      req.headers.get("x-forwarded-for") ||
      req.headers.get("x-real-ip") ||
      undefined;

    const confirmedPayment = await confirmOffChainPayment(
      authUser.userId,
      paymentId,
      { ipAddress }
    );

    return NextResponse.json(
      {
        success: true,
        data: {
          payment: confirmedPayment,
        },
      },
      { status: 200 }
    );
  } catch (error: any) {
    if (error.message?.includes("Unauthorized")) {
      return apiForbidden(error.message);
    }

    if (error.message?.includes("not found")) {
      return apiNotFound(error.message);
    }

    if (error.message?.includes("Cannot confirm")) {
      return apiBadRequest(error.message, "INVALID_STATE");
    }

    console.error("[POST /api/v1/payments/[id]/confirm] Error:", error);
    return apiInternalError(error, "Failed to confirm payment");
  }
}
