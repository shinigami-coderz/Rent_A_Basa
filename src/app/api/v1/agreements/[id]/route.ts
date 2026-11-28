/**
 * Rent_A_Basa - Single Agreement Details & Revision Endpoint
 * File: src/app/api/v1/agreements/[id]/route.ts
 *
 * Endpoints:
 *   GET   /api/v1/agreements/[id]: Retrieve full details of an agreement (contract parties only).
 *   PATCH /api/v1/agreements/[id]: Modify draft terms and recalculate RFC 8785 hash (contract parties only).
 */

import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/server/lib/lib.auth";
import { extractClientIp } from "@/server/lib/lib.rate-limiter";
import { isValidUuid } from "@/server/validators/validators.common";
import {
  getAgreementDetails,
  modifyAgreementTerms,
} from "@/server/services/services.agreement";
import { agreementTermsSchema } from "@/server/validators/validators.agreement";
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
 * Handles GET /api/v1/agreements/[id]
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await authenticateRequest(req);
    if (!authUser) {
      return apiUnauthorized("Authentication required to view agreement");
    }

    const { id } = await params;
    if (!id || !isValidUuid(id)) {
      return apiBadRequest("Valid Agreement UUID is required");
    }

    const agreement = await getAgreementDetails(id, authUser.userId);

    return NextResponse.json(
      {
        success: true,
        data: {
          agreement,
        },
      },
      { status: 200 }
    );
  } catch (error: any) {
    if (error.message?.includes("not found")) {
      return apiNotFound(error.message);
    }

    if (error.message?.includes("Unauthorized")) {
      return apiForbidden(error.message);
    }

    console.error("[GET /api/v1/agreements/[id]] Error:", error);
    return apiInternalError(error, "Failed to retrieve agreement details");
  }
}

/**
 * Handles PATCH /api/v1/agreements/[id]
 * Modifies agreement draft terms before locking.
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await authenticateRequest(req);
    if (!authUser) {
      return apiUnauthorized("Authentication required to modify agreement terms");
    }

    const { id } = await params;
    if (!id || !isValidUuid(id)) {
      return apiBadRequest("Valid Agreement UUID is required");
    }

    const body = await req.json().catch(() => null);
    if (!body) {
      return apiBadRequest("Request body must be valid JSON");
    }

    const validationResult = agreementTermsSchema.safeParse(body);
    if (!validationResult.success) {
      return apiValidationError(validationResult.error, "Invalid terms parameters");
    }

    const ipAddress = extractClientIp(req).slice(0, 45);

    const updated = await modifyAgreementTerms(
      authUser.userId,
      id,
      validationResult.data,
      { ipAddress }
    );

    return NextResponse.json(
      {
        success: true,
        data: {
          agreement: updated,
        },
      },
      { status: 200 }
    );
  } catch (error: any) {
    if (
      error.message?.includes("Hard Rule 6 Violation") ||
      error.message?.includes("Locked") ||
      error.message?.includes("Failed to update agreement terms")
    ) {
      return apiError(
        "Agreement terms cannot be edited once confirmed or locked",
        409,
        "CONFLICT"
      );
    }

    if (error.message?.includes("Unauthorized")) {
      return apiForbidden(error.message);
    }

    if (error.message?.includes("not found")) {
      return apiNotFound(error.message);
    }

    console.error("[PATCH /api/v1/agreements/[id]] Error:", error);
    return apiInternalError(error, "Failed to update agreement terms");
  }
}
