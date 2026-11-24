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
import { authenticateRequest } from "@/server/lib/lib.auth";
import { joinCommunity } from "@/server/services/services.community";
import {
  apiBadRequest,
  apiInternalError,
  apiNotFound,
  apiUnauthorized,
} from "@/server/lib/lib.response";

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
    if (!communityId) {
      return apiBadRequest("Community ID parameter is required");
    }

    const body = await req.json().catch(() => ({}));
    const unitLabel = body?.unitLabel || undefined;

    const member = await joinCommunity(authUser.userId, communityId, unitLabel);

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

    console.error("[POST /api/v1/communities/[id]/join] Error:", error);
    return apiInternalError(error, "Failed to join community");
  }
}
