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
import { disputeOffChainPayment } from "@/server/services/services.payment";
import { disputePaymentInputSchema } from "@/server/validators/validators.payment";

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
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "UNAUTHORIZED",
            message: "Authentication required to dispute rent payment",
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

    const body = await req.json().catch(() => null);
    if (!body) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "BAD_REQUEST",
            message: "Request body with dispute reason is required",
          },
        },
        { status: 400 }
      );
    }

    const validatedInput = disputePaymentInputSchema.parse(body);

    const ipAddress =
      req.headers.get("x-forwarded-for") ||
      req.headers.get("x-real-ip") ||
      undefined;

    const disputedPayment = await disputeOffChainPayment(
      authUser.userId,
      paymentId,
      validatedInput,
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
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Invalid dispute payload",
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

    if (error.message?.includes("Cannot dispute")) {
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

    console.error("[POST /api/v1/payments/[id]/dispute] Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: error.message || "Failed to dispute payment",
        },
      },
      { status: 500 }
    );
  }
}
