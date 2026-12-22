/**
 * Rent_A_Basa - Communities Discovery & Creation Endpoint
 * File: src/app/api/v1/communities/route.ts
 *
 * Description:
 *   Handles:
 *     - GET: Discover residential communities by area.
 *     - POST: Register a new residential community / apartment building.
 *
 * Follows naming convention: foldername.filename.extension
 */

import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/server/lib/lib.auth";
import { extractClientIp } from "@/server/lib/lib.rate-limiter";
import {
  createResidentialCommunity,
  discoverCommunities,
  getUserCommunities,
} from "@/server/services/services.community";
import { createCommunitySchema } from "@/server/validators/validators.community";
import {
  apiBadRequest,
  apiInternalError,
  apiUnauthorized,
  apiValidationError,
} from "@/server/lib/lib.response";

/**
 * Handles GET /api/v1/communities?area=Banani
 */
export async function GET(req: NextRequest) {
  try {
    const authUser = await authenticateRequest(req);
    if (!authUser) {
      return apiUnauthorized("Authentication required to discover communities");
    }

    const { searchParams } = new URL(req.url);
    const area = searchParams.get("area") || undefined;
    const mineOnly = searchParams.get("mine") === "true";

    const communities =
      mineOnly && authUser.role !== "admin"
        ? await getUserCommunities(authUser.userId)
        : await discoverCommunities(area);

    return NextResponse.json(
      {
        success: true,
        data: {
          communities,
          totalCount: communities.length,
        },
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("[GET /api/v1/communities] Error:", error);
    return apiInternalError(error, "Failed to discover communities");
  }
}

/**
 * Handles POST /api/v1/communities
 * Registers a new residential community/building.
 */
export async function POST(req: NextRequest) {
  try {
    const authUser = await authenticateRequest(req);
    if (!authUser) {
      return apiUnauthorized("Authentication required to create a community");
    }

    const body = await req.json().catch(() => null);
    if (!body) {
      return apiBadRequest("Request body is required");
    }

    const validationResult = createCommunitySchema.safeParse(body);
    if (!validationResult.success) {
      return apiValidationError(validationResult.error, "Invalid community payload");
    }

    const ipAddress = extractClientIp(req).slice(0, 45);

    const community = await createResidentialCommunity(
      authUser.userId,
      validationResult.data,
      { ipAddress }
    );

    return NextResponse.json(
      {
        success: true,
        data: {
          community,
        },
      },
      { status: 201 }
    );
  } catch (error: any) {
    if (error.name === "ZodError") {
      return apiValidationError(error, "Invalid community payload");
    }

    console.error("[POST /api/v1/communities] Error:", error);
    return apiInternalError(error, "Failed to create community");
  }
}
