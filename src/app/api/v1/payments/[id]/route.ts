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
import { getPaymentDetails } from "@/server/services/services.payment";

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
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "UNAUTHORIZED",
            message: "Authentication required to view payment details",
          },
        },
        { status: 401 }
      );
    }

    const { id: paymentId } = await params;
    if (!paymentId) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "BAD_REQUEST",
            message: "Payment ID parameter is required",
          },
        },
        { status: 400 }
      );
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

    console.error("[GET /api/v1/payments/[id]] Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: error.message || "Failed to retrieve payment details",
        },
      },
      { status: 500 }
    );
  }
}
