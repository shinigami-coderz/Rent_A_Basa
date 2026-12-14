/**
 * Rent_A_Basa - Single Community Details Endpoint
 * File: src/app/api/v1/communities/[id]/route.ts
 *
 * Description:
 *   Handles GET /api/v1/communities/[id] to fetch community overview and channels.
 *
 * Follows naming convention: foldername.filename.extension
 */

import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/server/lib/lib.auth";
import { isValidUuid } from "@/server/validators/validators.common";
import { getCommunityOverview } from "@/server/services/services.community";
import {
  apiBadRequest,
  apiInternalError,
  apiNotFound,
  apiUnauthorized,
} from "@/server/lib/lib.response";

/**
 * Handles GET /api/v1/communities/[id]
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await authenticateRequest(req);
    if (!authUser) {
      return apiUnauthorized("Authentication required to view community details");
    }

    const { id: communityId } = await params;
    if (!communityId || !isValidUuid(communityId)) {
      return apiBadRequest("Valid Community UUID parameter is required");
    }

    const overview = await getCommunityOverview(communityId);

    return NextResponse.json(
      {
        success: true,
        data: overview,
      },
      { status: 200 }
    );
  } catch (error: any) {
    if (error.message?.includes("not found")) {
      return apiNotFound(error.message);
    }

    console.error("[GET /api/v1/communities/[id]] Error:", error);
    return apiInternalError(error, "Failed to retrieve community details");
  }
}
