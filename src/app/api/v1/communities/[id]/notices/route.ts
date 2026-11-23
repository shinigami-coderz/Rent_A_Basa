/**
 * Rent_A_Basa - Community Notices Endpoint
 * File: src/app/api/v1/communities/[id]/notices/route.ts
 *
 * Description:
 *   Handles:
 *     - GET: List official notices for a building (pinned first).
 *     - POST: Admin/Landlord broadcasts an official announcement.
 *
 * Follows naming convention: foldername.filename.extension
 */

import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/server/lib/lib.auth";
import {
  publishNotice,
  getCommunityNotices,
} from "@/server/services/services.community";
import { createCommunityNoticeSchema } from "@/server/validators/validators.community";

/**
 * Handles GET /api/v1/communities/[id]/notices
 */
export async function GET(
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
            message: "Authentication required to view notices",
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

    const { searchParams } = new URL(req.url);
    const limit = parseInt(searchParams.get("limit") || "20", 10);

    const notices = await getCommunityNotices(
      authUser.userId,
      communityId,
      limit
    );

    return NextResponse.json(
      {
        success: true,
        data: {
          notices,
          totalCount: notices.length,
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

    console.error("[GET /api/v1/communities/[id]/notices] Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: error.message || "Failed to retrieve notices",
        },
      },
      { status: 500 }
    );
  }
}

/**
 * Handles POST /api/v1/communities/[id]/notices
 * Admin/Landlord broadcasts an official announcement.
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
            message: "Authentication required to publish notices",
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

    const validatedInput = createCommunityNoticeSchema.parse(body);

    const ipAddress =
      req.headers.get("x-forwarded-for") ||
      req.headers.get("x-real-ip") ||
      undefined;

    const notice = await publishNotice(
      authUser.userId,
      communityId,
      validatedInput,
      { ipAddress }
    );

    return NextResponse.json(
      {
        success: true,
        data: {
          notice,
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
            message: "Invalid notice payload",
            details: error.errors,
          },
        },
        { status: 422 }
      );
    }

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

    console.error("[POST /api/v1/communities/[id]/notices] Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: error.message || "Failed to publish notice",
        },
      },
      { status: 500 }
    );
  }
}
