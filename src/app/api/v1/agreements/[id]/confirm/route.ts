/**
 * Rent_A_Basa - Agreement Confirmation Endpoint
 * File: src/app/api/v1/agreements/[id]/confirm/route.ts
 *
 * Endpoint: POST /api/v1/agreements/[id]/confirm
 *
 * Advances agreement status to 'confirmed' once terms are mutually agreed upon.
 */

import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/server/lib/lib.auth";
import { findUserById } from "@/server/db/repositories/repositories.user";
import { extractClientIp } from "@/server/lib/lib.rate-limiter";
import { isValidUuid } from "@/server/validators/validators.common";
import { confirmAgreement } from "@/server/services/services.agreement";
import {
  apiBadRequest,
  apiError,
  apiForbidden,
  apiInternalError,
  apiNotFound,
  apiUnauthorized,
} from "@/server/lib/lib.response";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await authenticateRequest(req);
    if (!authUser) {
      return apiUnauthorized("Authentication required to confirm agreement");
    }

    const user = await findUserById(authUser.userId);
    if (!user?.nid_verified) {
      return apiForbidden(
        "National ID (NID) verification is required before confirming a rental agreement."
      );
    }

    const { id } = await params;
    if (!id || !isValidUuid(id)) {
      return apiBadRequest("Valid Agreement UUID is required");
    }

    const ipAddress = extractClientIp(req).slice(0, 45);
    const confirmed = await confirmAgreement(authUser.userId, id, { ipAddress });

    return NextResponse.json(
      {
        success: true,
        data: {
          agreement: confirmed,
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

    if (error.message?.includes("already been recorded")) {
      return apiError(error.message, 409, "CONFLICT");
    }

    if (error.message?.includes("Cannot confirm agreement")) {
      return apiBadRequest(error.message);
    }

    console.error("[POST /api/v1/agreements/[id]/confirm] Error:", error);
    return apiInternalError(error, "Failed to confirm agreement");
  }
}
