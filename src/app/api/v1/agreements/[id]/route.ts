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
import {
  getAgreementDetails,
  modifyAgreementTerms,
} from "@/server/services/services.agreement";
import { agreementTermsSchema } from "@/server/validators/validators.agreement";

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
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "UNAUTHORIZED",
            message: "Authentication required to view agreement",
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

    console.error("[GET /api/v1/agreements/[id]] Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: error.message || "Failed to retrieve agreement details",
        },
      },
      { status: 500 }
    );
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
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "UNAUTHORIZED",
            message: "Authentication required to modify agreement terms",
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

    const validationResult = agreementTermsSchema.safeParse(body);
    if (!validationResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Invalid terms parameters",
            details: validationResult.error.flatten().fieldErrors,
          },
        },
        { status: 422 }
      );
    }

    const forwardedFor = req.headers.get("x-forwarded-for");
    const ipAddress = forwardedFor ? forwardedFor.split(",")[0].trim() : "127.0.0.1";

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
    if (error.message?.includes("Hard Rule 6 Violation") || error.message?.includes("Locked")) {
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

    console.error("[PATCH /api/v1/agreements/[id]] Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: error.message || "Failed to update agreement terms",
        },
      },
      { status: 500 }
    );
  }
}
