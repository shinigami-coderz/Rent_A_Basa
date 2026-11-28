/**
 * Rent_A_Basa - Single Payment Record Route Handler
 * File: src/app/api/v1/payments/[id]/route.ts
 *
 * Description:
 *   Handles GET /api/v1/payments/[id] to fetch single payment details
 *   including agreement and participant information.
 *
 * Follows naming convention: foldername.filename.extension
 */

import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/server/lib/lib.auth";
import { isValidUuid } from "@/server/validators/validators.common";
import { getPaymentDetails } from "@/server/services/services.payment";
import {
  apiBadRequest,
  apiForbidden,
  apiInternalError,
  apiNotFound,
  apiUnauthorized,
} from "@/server/lib/lib.response";

/**
 * Handles GET /api/v1/payments/[id]
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await authenticateRequest(req);
    if (!authUser) {
      return apiUnauthorized("Authentication required to view payment details");
    }

    const { id: paymentId } = await params;
    if (!paymentId || !isValidUuid(paymentId)) {
      return apiBadRequest("Valid Payment UUID parameter is required");
    }

    const payment = await getPaymentDetails(authUser.userId, paymentId);

    return NextResponse.json(
      {
        success: true,
        data: {
          payment,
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

    console.error("[GET /api/v1/payments/[id]] Error:", error);
    return apiInternalError(error, "Failed to retrieve payment details");
  }
}
