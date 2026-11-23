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
import {
  apiBadRequest,
  apiForbidden,
  apiInternalError,
  apiNotFound,
  apiUnauthorized,
  apiValidationError,
} from "@/server/lib/lib.response";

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
      return apiUnauthorized("Authentication required to view notices");
    }

    const { id: communityId } = await params;
    if (!communityId) {
      return apiBadRequest("Community ID parameter is required");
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
      return apiForbidden(error.message);
    }

    if (error.message?.includes("not found")) {
      return apiNotFound(error.message);
    }

    console.error("[GET /api/v1/communities/[id]/notices] Error:", error);
    return apiInternalError(error, "Failed to retrieve notices");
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
      return apiUnauthorized("Authentication required to publish notices");
    }

    const { id: communityId } = await params;
    if (!communityId) {
      return apiBadRequest("Community ID parameter is required");
    }

    const body = await req.json().catch(() => null);
    if (!body) {
      return apiBadRequest("Request body is required");
    }

    const validationResult = createCommunityNoticeSchema.safeParse(body);
    if (!validationResult.success) {
      return apiValidationError(validationResult.error, "Invalid notice payload");
    }

    const ipAddress =
      req.headers.get("x-forwarded-for") ||
      req.headers.get("x-real-ip") ||
      undefined;

    const notice = await publishNotice(
      authUser.userId,
      communityId,
      validationResult.data,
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
      return apiValidationError(error, "Invalid notice payload");
    }

    if (error.message?.includes("Unauthorized")) {
      return apiForbidden(error.message);
    }

    if (error.message?.includes("not found")) {
      return apiNotFound(error.message);
    }

    console.error("[POST /api/v1/communities/[id]/notices] Error:", error);
    return apiInternalError(error, "Failed to publish notice");
  }
}
