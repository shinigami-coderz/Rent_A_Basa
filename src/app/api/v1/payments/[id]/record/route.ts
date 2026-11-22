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
import { recordOffChainPayment } from "@/server/services/services.payment";
import { recordPaymentInputSchema } from "@/server/validators/validators.payment";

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
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "UNAUTHORIZED",
            message: "Authentication required to record rent payment",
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
            message: "Request body is required",
          },
        },
        { status: 400 }
      );
    }

    const validatedInput = recordPaymentInputSchema.parse(body);

    const ipAddress =
      req.headers.get("x-forwarded-for") ||
      req.headers.get("x-real-ip") ||
      undefined;
    const userAgent = req.headers.get("user-agent") || undefined;

    const updatedPayment = await recordOffChainPayment(
      authUser.userId,
      paymentId,
      validatedInput,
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
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Invalid payment submission payload",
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

    if (error.message?.includes("already confirmed")) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "CONFLICT",
            message: error.message,
          },
        },
        { status: 409 }
      );
    }

    console.error("[POST /api/v1/payments/[id]/record] Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: error.message || "Failed to record payment",
        },
      },
      { status: 500 }
    );
  }
}
