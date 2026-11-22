/**
 * Rent_A_Basa - Agreement Rent Payments Route Handler
 * File: src/app/api/v1/agreements/[id]/payments/route.ts
 *
 * Description:
 *   Handles:
 *     - GET: Retrieves the full monthly rent payment schedule and ledger for an agreement.
 *     - POST: Records an off-chain payment made by the tenant for a specific schedule item.
 *
 * Rules:
 *   - Hard Rule 1 (No money movement): Records and evidence only.
 *   - Only agreement participants (landlord or tenant) can view payments.
 *   - Only the tenant can record off-chain payments.
 *
 * Follows naming convention: foldername.filename.extension
 */

import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/server/lib/lib.auth";
import {
  getRentSchedule,
  recordOffChainPayment,
} from "@/server/services/services.payment";
import { recordPaymentInputSchema } from "@/server/validators/validators.payment";

/**
 * Handles GET /api/v1/agreements/[id]/payments
 * Returns the rent payment schedule and status history for the agreement.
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
            message: "Authentication required to view rent schedule",
          },
        },
        { status: 401 }
      );
    }

    const { id: agreementId } = await params;
    if (!agreementId) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "BAD_REQUEST",
            message: "Agreement ID parameter is required",
          },
        },
        { status: 400 }
      );
    }

    const payments = await getRentSchedule(authUser.userId, agreementId);

    return NextResponse.json(
      {
        success: true,
        data: {
          agreementId,
          payments,
          totalCount: payments.length,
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

    console.error("[GET /api/v1/agreements/[id]/payments] Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: error.message || "Failed to retrieve rent payment schedule",
        },
      },
      { status: 500 }
    );
  }
}

/**
 * Handles POST /api/v1/agreements/[id]/payments
 * Records an off-chain payment submitted by the tenant.
 * Expects { paymentId: string, paymentMethod, transactionReference, receiptUrl, notes, paidAt }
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

    const { id: agreementId } = await params;
    if (!agreementId) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "BAD_REQUEST",
            message: "Agreement ID parameter is required",
          },
        },
        { status: 400 }
      );
    }

    const body = await req.json().catch(() => null);
    if (!body || !body.paymentId) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "BAD_REQUEST",
            message: "Missing request body or paymentId",
          },
        },
        { status: 400 }
      );
    }

    const { paymentId, ...paymentData } = body;
    const validatedInput = recordPaymentInputSchema.parse(paymentData);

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

    console.error("[POST /api/v1/agreements/[id]/payments] Error:", error);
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
