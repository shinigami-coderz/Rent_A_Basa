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
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "UNAUTHORIZED",
            message: "Authentication required to confirm rent payment",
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

    if (error.message?.includes("Cannot confirm")) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "INVALID_STATE",
            message: error.message,
          },
        },
        { status: 400 }
      );
    }

    console.error("[POST /api/v1/payments/[id]/confirm] Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: error.message || "Failed to confirm payment",
        },
      },
      { status: 500 }
    );
  }
}
