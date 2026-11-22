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
import { confirmConditionInspection } from "@/server/services/services.condition";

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
            message: "Authentication required to confirm condition log",
          },
        },
        { status: 401 }
      );
    }

    const { id } = await params;
    if (!id) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "BAD_REQUEST",
            message: "Condition log ID is required",
          },
        },
        { status: 400 }
      );
    }

    const forwardedFor = req.headers.get("x-forwarded-for");
    const ipAddress = forwardedFor ? forwardedFor.split(",")[0].trim() : "127.0.0.1";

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

    console.error("[POST /api/v1/condition-logs/[id]/confirm] Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: error.message || "Failed to confirm condition log",
        },
      },
      { status: 500 }
    );
  }
}
