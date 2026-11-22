/**
 * Rent_A_Basa - Listing Status Mutation Endpoint
 * File: src/app/api/v1/listings/[id]/status/route.ts
 *
 * Endpoint: PATCH /api/v1/listings/[id]/status
 *
 * Allows the author of a listing to change its lifecycle status (active, rented, paused, archived).
 * Enforces ownership authorization and records an audit log.
 */

import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/server/lib/lib.auth";
import { changeListingStatus } from "@/server/services/services.listing";
import { z } from "zod";

const statusUpdateSchema = z.object({
  status: z.enum(["active", "rented", "paused", "archived"]),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // 1. Authenticate user
    const authUser = await authenticateRequest(req);
    if (!authUser) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "UNAUTHORIZED",
            message: "Authentication required to update listing status",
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
            message: "Listing ID is required",
          },
        },
        { status: 400 }
      );
    }

    // 2. Validate request body
    const body = await req.json().catch(() => null);
    const validation = statusUpdateSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Invalid status value",
            details: validation.error.flatten().fieldErrors,
          },
        },
        { status: 422 }
      );
    }

    // 3. Extract IP for audit trail
    const forwardedFor = req.headers.get("x-forwarded-for");
    const ipAddress = forwardedFor ? forwardedFor.split(",")[0].trim() : "127.0.0.1";

    // 4. Perform update via domain service
    const updated = await changeListingStatus(
      authUser.userId,
      id,
      validation.data.status,
      { ipAddress }
    );

    return NextResponse.json(
      {
        success: true,
        data: {
          listing: updated,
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

    console.error("[PATCH /api/v1/listings/[id]/status] Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: error.message || "Failed to update listing status",
        },
      },
      { status: 500 }
    );
  }
}
