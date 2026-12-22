/**
 * Rent_A_Basa - Platform Admin Broadcast Notice Endpoint
 * File: src/app/api/v1/communities/broadcast/route.ts
 *
 * Description:
 *   Handles POST /api/v1/communities/broadcast so platform administrators
 *   can publish a special broadcast notice across every community at once.
 */

import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/server/lib/lib.auth";
import { extractClientIp } from "@/server/lib/lib.rate-limiter";
import { broadcastNoticeToAllCommunities } from "@/server/services/services.community";
import { createCommunityNoticeSchema } from "@/server/validators/validators.community";
import {
  apiBadRequest,
  apiForbidden,
  apiInternalError,
  apiUnauthorized,
  apiValidationError,
} from "@/server/lib/lib.response";

export async function POST(req: NextRequest) {
  try {
    const authUser = await authenticateRequest(req);
    if (!authUser) {
      return apiUnauthorized("Authentication required to broadcast notices");
    }

    if (authUser.role !== "admin") {
      return apiForbidden(
        "Only platform administrators can broadcast notices to all communities"
      );
    }

    const body = await req.json().catch(() => null);
    if (!body) {
      return apiBadRequest("Request body is required");
    }

    const validation = createCommunityNoticeSchema.safeParse(body);
    if (!validation.success) {
      return apiValidationError(validation.error, "Invalid broadcast payload");
    }

    const ipAddress = extractClientIp(req).slice(0, 45);
    const result = await broadcastNoticeToAllCommunities(
      authUser.userId,
      validation.data,
      { ipAddress }
    );

    return NextResponse.json(
      {
        success: true,
        message: `Broadcast notice published to ${result.count} communities`,
        data: result,
      },
      { status: 201 }
    );
  } catch (error: any) {
    if (error.message?.includes("Unauthorized")) {
      return apiForbidden(error.message);
    }
    console.error("[POST /api/v1/communities/broadcast] Error:", error);
    return apiInternalError(error, "Failed to broadcast notice");
  }
}
