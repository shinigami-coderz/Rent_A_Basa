/**
 * Rent_A_Basa - Join Community Endpoint
 * File: src/app/api/v1/communities/[id]/join/route.ts
 *
 * Description:
 *   Handles POST /api/v1/communities/[id]/join for residents to join an
 *   apartment building community with optional unit/flat designations.
 *
 * Follows naming convention: foldername.filename.extension
 */

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { authenticateRequest } from "@/server/lib/lib.auth";
import { isValidUuid } from "@/server/validators/validators.common";
import { joinCommunity } from "@/server/services/services.community";
import {
  apiBadRequest,
  apiForbidden,
  apiInternalError,
  apiNotFound,
  apiUnauthorized,
  apiValidationError,
} from "@/server/lib/lib.response";

const joinCommunitySchema = z.object({
  unitLabel: z
    .string()
    .trim()
    .min(1, "Unit label cannot be empty if provided")
    .max(100, "Unit label cannot exceed 100 characters")
    .optional(),
});

/**
 * Handles POST /api/v1/communities/[id]/join
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await authenticateRequest(req);
    if (!authUser) {
      return apiUnauthorized("Authentication required to join community");
    }

    const { id: communityId } = await params;
    if (!communityId || !isValidUuid(communityId)) {
      return apiBadRequest("Valid Community UUID parameter is required");
    }

    const body = await req.json().catch(() => ({}));
    const validation = joinCommunitySchema.safeParse(body || {});
    if (!validation.success) {
      return apiValidationError(validation.error, "Invalid community join payload", 400);
    }

    const member = await joinCommunity(
      authUser.userId,
      communityId,
      validation.data.unitLabel
    );

    return NextResponse.json(
      {
        success: true,
        data: {
          member,
        },
      },
      { status: 200 }
    );
  } catch (error: any) {
    if (error.message?.includes("not found")) {
      return apiNotFound(error.message);
    }
    if (
      error.message?.includes("Unauthorized") ||
      error.message?.includes("Forbidden")
    ) {
      return apiForbidden(error.message);
    }

    console.error("[POST /api/v1/communities/[id]/join] Error:", error);
    return apiInternalError(error, "Failed to join community");
  }
}
