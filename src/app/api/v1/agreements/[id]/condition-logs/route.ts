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
import {
  submitConditionLog,
  getConditionLogsForAgreement,
} from "@/server/services/services.condition";
import { createConditionLogSchema } from "@/server/validators/validators.condition";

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
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "UNAUTHORIZED",
            message: "Authentication required to view condition logs",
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
            message: "Agreement ID is required",
          },
        },
        { status: 400 }
      );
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

    console.error("[GET /api/v1/agreements/[id]/condition-logs] Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: error.message || "Failed to retrieve condition logs",
        },
      },
      { status: 500 }
    );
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
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "UNAUTHORIZED",
            message: "Authentication required to submit condition log",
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
            message: "Agreement ID is required",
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
            message: "Request body must be valid JSON",
          },
        },
        { status: 400 }
      );
    }

    const validationResult = createConditionLogSchema.safeParse(body);
    if (!validationResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Invalid condition log data",
            details: validationResult.error.flatten().fieldErrors,
          },
        },
        { status: 422 }
      );
    }

    const forwardedFor = req.headers.get("x-forwarded-for");
    const ipAddress = forwardedFor ? forwardedFor.split(",")[0].trim() : "127.0.0.1";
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

    if (error.message?.includes("unique_agreement_log_kind") || error.message?.includes("duplicate")) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "CONFLICT",
            message: "A condition log of this kind (move-in/move-out) has already been logged for this agreement",
          },
        },
        { status: 409 }
      );
    }

    console.error("[POST /api/v1/agreements/[id]/condition-logs] Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: error.message || "Failed to submit condition log",
        },
      },
      { status: 500 }
    );
  }
}
