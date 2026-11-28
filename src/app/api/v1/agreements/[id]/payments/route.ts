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
import { extractClientIp } from "@/server/lib/lib.rate-limiter";
import { authenticateRequest } from "@/server/lib/lib.auth";
import { isValidUuid } from "@/server/validators/validators.common";
import {
  getRentSchedule,
  recordOffChainPayment,
} from "@/server/services/services.payment";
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
      return apiUnauthorized("Authentication required to view rent schedule");
    }

    const { id: agreementId } = await params;
    if (!agreementId || !isValidUuid(agreementId)) {
      return apiBadRequest("Valid Agreement UUID parameter is required");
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
      return apiForbidden(error.message);
    }

    if (error.message?.includes("not found")) {
      return apiNotFound(error.message);
    }

    console.error("[GET /api/v1/agreements/[id]/payments] Error:", error);
    return apiInternalError(error, "Failed to retrieve rent payment schedule");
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
      return apiUnauthorized("Authentication required to record rent payment");
    }

    const { id: agreementId } = await params;
    if (!agreementId || !isValidUuid(agreementId)) {
      return apiBadRequest("Valid Agreement UUID parameter is required");
    }

    const body = await req.json().catch(() => null);
    if (!body || !body.paymentId || !isValidUuid(String(body.paymentId))) {
      return apiBadRequest("Missing request body or valid paymentId UUID");
    }

    const { paymentId, ...paymentData } = body;
    const validationResult = recordPaymentInputSchema.safeParse(paymentData);
    if (!validationResult.success) {
      return apiValidationError(validationResult.error, "Invalid payment submission payload");
    }

    const ipAddress = extractClientIp(req);
    const userAgent = req.headers.get("user-agent") || undefined;

    const updatedPayment = await recordOffChainPayment(
      authUser.userId,
      paymentId,
      validationResult.data,
      { ipAddress, userAgent, agreementId }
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

    console.error("[POST /api/v1/agreements/[id]/payments] Error:", error);
    return apiInternalError(error, "Failed to record payment");
  }
}
