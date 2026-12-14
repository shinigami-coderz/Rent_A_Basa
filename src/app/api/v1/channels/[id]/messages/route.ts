/**
 * Rent_A_Basa - Channel Discussion & Messages Endpoint
 * File: src/app/api/v1/channels/[id]/messages/route.ts
 *
 * Description:
 *   Handles:
 *     - GET: Retrieve paginated chat history for a channel.
 *     - POST: Post a message into a community channel.
 *
 * Rules:
 *   - Only community members can view or post messages.
 *   - Regular residents cannot write directly to #notices channel.
 *
 * Follows naming convention: foldername.filename.extension
 */

import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/server/lib/lib.auth";
import { isValidUuid } from "@/server/validators/validators.common";
import {
  sendChannelMessage,
  getChannelMessages,
} from "@/server/services/services.community";
import { postCommunityMessageSchema } from "@/server/validators/validators.community";
import {
  apiBadRequest,
  apiForbidden,
  apiInternalError,
  apiNotFound,
  apiUnauthorized,
  apiValidationError,
} from "@/server/lib/lib.response";

/**
 * Handles GET /api/v1/channels/[id]/messages?limit=50&before=ISO_DATE
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await authenticateRequest(req);
    if (!authUser) {
      return apiUnauthorized("Authentication required to view channel messages");
    }

    const { id: channelId } = await params;
    if (!channelId || !isValidUuid(channelId)) {
      return apiBadRequest("Valid Channel UUID parameter is required");
    }

    const { searchParams } = new URL(req.url);
    const rawLimit = parseInt(searchParams.get("limit") || "50", 10);
    const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(rawLimit, 1), 100) : 50;
    const beforeStr = searchParams.get("before");
    const parsedBefore = beforeStr ? new Date(beforeStr) : undefined;
    const before =
      parsedBefore && !Number.isNaN(parsedBefore.getTime()) ? parsedBefore : undefined;

    const messages = await getChannelMessages(
      authUser.userId,
      channelId,
      limit,
      before
    );

    return NextResponse.json(
      {
        success: true,
        data: {
          channelId,
          messages,
          count: messages.length,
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

    console.error("[GET /api/v1/channels/[id]/messages] Error:", error);
    return apiInternalError(error, "Failed to retrieve channel messages");
  }
}

/**
 * Handles POST /api/v1/channels/[id]/messages
 * Post a chat message in a community channel.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await authenticateRequest(req);
    if (!authUser) {
      return apiUnauthorized("Authentication required to post messages");
    }

    const { id: channelId } = await params;
    if (!channelId || !isValidUuid(channelId)) {
      return apiBadRequest("Valid Channel UUID parameter is required");
    }

    const body = await req.json().catch(() => null);
    if (!body) {
      return apiBadRequest("Request body is required");
    }

    const validationResult = postCommunityMessageSchema.safeParse(body);
    if (!validationResult.success) {
      return apiValidationError(validationResult.error, "Invalid message payload");
    }

    const message = await sendChannelMessage(
      authUser.userId,
      channelId,
      validationResult.data
    );

    return NextResponse.json(
      {
        success: true,
        data: {
          message,
        },
      },
      { status: 201 }
    );
  } catch (error: any) {
    if (error.name === "ZodError") {
      return apiValidationError(error, "Invalid message payload");
    }

    if (error.message?.includes("Unauthorized") || error.message?.includes("reserved for administrative")) {
      return apiForbidden(error.message);
    }

    if (error.message?.includes("not found")) {
      return apiNotFound(error.message);
    }

    console.error("[POST /api/v1/channels/[id]/messages] Error:", error);
    return apiInternalError(error, "Failed to post message");
  }
}
