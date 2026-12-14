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
import { extractClientIp } from "@/server/lib/lib.rate-limiter";
import { isValidUuid } from "@/server/validators/validators.common";
import { changeListingStatus } from "@/server/services/services.listing";
import { z } from "zod";
import {
  apiBadRequest,
  apiUnauthorized,
  apiForbidden,
  apiNotFound,
  apiValidationError,
  apiInternalError,
} from "@/server/lib/lib.response";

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
      return apiUnauthorized("Authentication required to update listing status");
    }

    const { id } = await params;
    if (!id || !isValidUuid(id)) {
      return apiBadRequest("Valid Listing UUID is required in URL parameters");
    }

    // 2. Validate request body
    const body = await req.json().catch(() => null);
    if (!body) {
      return apiBadRequest("Request body must be valid JSON");
    }

    const validation = statusUpdateSchema.safeParse(body);
    if (!validation.success) {
      return apiValidationError(
        validation.error,
        "Invalid listing status value",
        422
      );
    }

    // 3. Extract IP for audit trail
    const ipAddress = extractClientIp(req).slice(0, 45);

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
        message: `Listing status successfully updated to '${validation.data.status}'`,
        data: {
          listing: updated,
        },
      },
      { status: 200 }
    );
  } catch (error: any) {
    if (error.message?.includes("Unauthorized")) {
      return apiForbidden(`Permission denied: ${error.message}`);
    }

    if (error.message?.includes("not found")) {
      return apiNotFound(`Listing not found: ${error.message}`);
    }

    console.error("[PATCH /api/v1/listings/[id]/status] Error:", error);
    return apiInternalError(
      error,
      "Failed to update listing status"
    );
  }
}
