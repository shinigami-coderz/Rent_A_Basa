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
            message: "Authentication required to confirm agreement",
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
            message: "Agreement ID is required",
          },
        },
        { status: 400 }
      );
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

    console.error("[POST /api/v1/agreements/[id]/confirm] Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: error.message || "Failed to confirm agreement",
        },
      },
      { status: 500 }
    );
  }
}
