/**
 * Rent_A_Basa - Agreement Condition Logs Endpoint
 * File: src/app/api/v1/agreements/[id]/condition-logs/route.ts
 *
 * Endpoints:
 *   GET  /api/v1/agreements/[id]/condition-logs: List all inspection logs for the agreement.
 *   POST /api/v1/agreements/[id]/condition-logs: Submit a new move-in or move-out condition log with photos.
 *
 * Requires authenticated user who is a party to the agreement (landlord or tenant).
 */

import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/server/lib/lib.auth";
import { extractClientIp } from "@/server/lib/lib.rate-limiter";
import { isValidUuid } from "@/server/validators/validators.common";
import {
  submitConditionLog,
  getConditionLogsForAgreement,
} from "@/server/services/services.condition";
import { createConditionLogSchema } from "@/server/validators/validators.condition";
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
 * Handles GET /api/v1/agreements/[id]/condition-logs
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await authenticateRequest(req);
    if (!authUser) {
      return apiUnauthorized("Authentication required to view condition logs");
    }

    const { id: agreementId } = await params;
    if (!agreementId || !isValidUuid(agreementId)) {
      return apiBadRequest("Valid Agreement UUID is required");
    }

    const logs = await getConditionLogsForAgreement(authUser.userId, agreementId);

    return NextResponse.json(
      {
        success: true,
        data: {
          conditionLogs: logs,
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

    console.error("[GET /api/v1/agreements/[id]/condition-logs] Error:", error);
    return apiInternalError(error, "Failed to retrieve condition logs");
  }
}

/**
 * Handles POST /api/v1/agreements/[id]/condition-logs
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await authenticateRequest(req);
    if (!authUser) {
      return apiUnauthorized("Authentication required to submit condition log");
    }

    const { id: agreementId } = await params;
    if (!agreementId || !isValidUuid(agreementId)) {
      return apiBadRequest("Valid Agreement UUID is required");
    }

    const body = await req.json().catch(() => null);
    if (!body) {
      return apiBadRequest("Request body must be valid JSON");
    }

    const validationResult = createConditionLogSchema.safeParse(body);
    if (!validationResult.success) {
      return apiValidationError(validationResult.error, "Invalid condition log data");
    }

    const ipAddress = extractClientIp(req).slice(0, 45);
    const userAgent = req.headers.get("user-agent") || "unknown";

    const createdLog = await submitConditionLog(
      authUser.userId,
      agreementId,
      validationResult.data,
      { ipAddress, userAgent }
    );

    return NextResponse.json(
      {
        success: true,
        data: {
          conditionLog: createdLog,
        },
      },
      { status: 201 }
    );
  } catch (error: any) {
    if (error.message?.includes("Unauthorized")) {
      return apiForbidden(error.message);
    }

    if (error.message?.includes("unique_agreement_log_kind") || error.message?.includes("duplicate")) {
      return apiError(
        "A condition log of this kind (move-in/move-out) has already been logged for this agreement",
        409,
        "CONFLICT"
      );
    }

    console.error("[POST /api/v1/agreements/[id]/condition-logs] Error:", error);
    return apiInternalError(error, "Failed to submit condition log");
  }
}
