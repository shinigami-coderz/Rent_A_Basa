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
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "UNAUTHORIZED",
            message: "Authentication required to join community",
          },
        },
        { status: 401 }
      );
    }

    const { id: communityId } = await params;
    if (!communityId) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "BAD_REQUEST",
            message: "Community ID parameter is required",
          },
        },
        { status: 400 }
      );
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

    console.error("[POST /api/v1/communities/[id]/join] Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: error.message || "Failed to join community",
        },
      },
      { status: 500 }
    );
  }
}
