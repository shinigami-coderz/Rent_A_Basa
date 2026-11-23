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
import {
  createResidentialCommunity,
  discoverCommunities,
} from "@/server/services/services.community";
import { createCommunitySchema } from "@/server/validators/validators.community";

/**
 * Handles GET /api/v1/communities?area=Banani
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const area = searchParams.get("area") || undefined;

    const communities = await discoverCommunities(area);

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
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: error.message || "Failed to discover communities",
        },
      },
      { status: 500 }
    );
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
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "UNAUTHORIZED",
            message: "Authentication required to create a community",
          },
        },
        { status: 401 }
      );
    }

    const body = await req.json().catch(() => null);
    if (!body) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "BAD_REQUEST",
            message: "Request body is required",
          },
        },
        { status: 400 }
      );
    }

    const validatedInput = createCommunitySchema.parse(body);

    const ipAddress =
      req.headers.get("x-forwarded-for") ||
      req.headers.get("x-real-ip") ||
      undefined;

    const community = await createResidentialCommunity(
      authUser.userId,
      validatedInput,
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
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Invalid community payload",
            details: error.errors,
          },
        },
        { status: 422 }
      );
    }

    console.error("[POST /api/v1/communities] Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: error.message || "Failed to create community",
        },
      },
      { status: 500 }
    );
  }
}
