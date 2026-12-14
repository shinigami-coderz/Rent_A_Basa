/**
 * Rent_A_Basa - Condition Log Confirmation Endpoint
 * File: src/app/api/v1/condition-logs/[id]/confirm/route.ts
 *
 * Endpoint: POST /api/v1/condition-logs/[id]/confirm
 *
 * Allows the counterparty to inspect and confirm the submitted condition log,
 * permanently triggering the PostgreSQL immutability lock per Hard Rule 6.
 */

import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/server/lib/lib.auth";
import { extractClientIp } from "@/server/lib/lib.rate-limiter";
import { isValidUuid } from "@/server/validators/validators.common";
import { confirmConditionInspection } from "@/server/services/services.condition";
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
      return apiUnauthorized("Authentication required to confirm condition log");
    }

    const { id } = await params;
    if (!id || !isValidUuid(id)) {
      return apiBadRequest("Valid Condition log UUID is required");
    }

    const ipAddress = extractClientIp(req).slice(0, 45);

    const confirmed = await confirmConditionInspection(authUser.userId, id, {
      ipAddress,
    });

    return NextResponse.json(
      {
        success: true,
        data: {
          conditionLog: confirmed,
        },
      },
      { status: 200 }
    );
  } catch (error: any) {
    if (error.message?.includes("Unauthorized")) {
      return apiForbidden(error.message);
    }

    if (error.message?.includes("already confirmed")) {
      return apiError(error.message, 409, "CONFLICT");
    }

    if (error.message?.includes("not found")) {
      return apiNotFound(error.message);
    }

    console.error("[POST /api/v1/condition-logs/[id]/confirm] Error:", error);
    return apiInternalError(error, "Failed to confirm condition log");
  }
}
