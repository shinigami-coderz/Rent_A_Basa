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
import { confirmAgreement } from "@/server/services/services.agreement";
import {
  apiBadRequest,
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

    const { id } = await params;
    if (!id) {
      return apiBadRequest("Agreement ID is required");
    }

    const confirmed = await confirmAgreement(authUser.userId, id);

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

    console.error("[POST /api/v1/agreements/[id]/confirm] Error:", error);
    return apiInternalError(error, "Failed to confirm agreement");
  }
}
