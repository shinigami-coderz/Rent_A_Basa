/**
 * Rent_A_Basa - Agreements Collection Endpoint
 * File: src/app/api/v1/agreements/route.ts
 *
 * Endpoints:
 *   GET  /api/v1/agreements: List all agreements where current user participates (landlord or tenant).
 *   POST /api/v1/agreements: Initiate a new digital tenancy agreement draft with RFC 8785 canonical hash.
 *
 * Requires authenticated user.
 */

import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/server/lib/lib.auth";
import {
  initiateAgreementDraft,
  listUserAgreements,
} from "@/server/services/services.agreement";
import { createAgreementDraftSchema } from "@/server/validators/validators.agreement";

/**
 * Handles GET /api/v1/agreements
 * Returns all active and historical agreements for the authenticated user.
 */
export async function GET(req: NextRequest) {
  try {
    const authUser = await authenticateRequest(req);
    if (!authUser) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "UNAUTHORIZED",
            message: "Authentication required to view agreements",
          },
        },
        { status: 401 }
      );
    }

    const agreements = await listUserAgreements(authUser.userId);

    return NextResponse.json(
      {
        success: true,
        data: {
          agreements,
        },
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("[GET /api/v1/agreements] Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: error.message || "Failed to retrieve agreements",
        },
      },
      { status: 500 }
    );
  }
}

/**
 * Handles POST /api/v1/agreements
 * Initiates a new digital tenancy agreement draft.
 */
export async function POST(req: NextRequest) {
  try {
    // 1. Authenticate user
    const authUser = await authenticateRequest(req);
    if (!authUser) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "UNAUTHORIZED",
            message: "Authentication required to initiate agreement draft",
          },
        },
        { status: 401 }
      );
    }

    // 2. Parse and validate JSON body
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

    const validationResult = createAgreementDraftSchema.safeParse(body);
    if (!validationResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Invalid agreement draft terms",
            details: validationResult.error.flatten().fieldErrors,
          },
        },
        { status: 422 }
      );
    }

    // 3. Extract client IP and User-Agent for audit log tracking
    const forwardedFor = req.headers.get("x-forwarded-for");
    const ipAddress = forwardedFor ? forwardedFor.split(",")[0].trim() : "127.0.0.1";
    const userAgent = req.headers.get("user-agent") || "unknown";

    // 4. Initiate draft via domain service
    const agreement = await initiateAgreementDraft(
      authUser.userId,
      validationResult.data,
      { ipAddress, userAgent }
    );

    return NextResponse.json(
      {
        success: true,
        data: {
          agreement,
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

    console.error("[POST /api/v1/agreements] Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: error.message || "Failed to initiate agreement draft",
        },
      },
      { status: 500 }
    );
  }
}
