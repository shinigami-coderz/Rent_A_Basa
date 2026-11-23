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
import {
  sendChannelMessage,
  getChannelMessages,
} from "@/server/services/services.community";
import { postCommunityMessageSchema } from "@/server/validators/validators.community";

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
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "UNAUTHORIZED",
            message: "Authentication required to view channel messages",
          },
        },
        { status: 401 }
      );
    }

    const { id: channelId } = await params;
    if (!channelId) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "BAD_REQUEST",
            message: "Channel ID parameter is required",
          },
        },
        { status: 400 }
      );
    }

    const { searchParams } = new URL(req.url);
    const limit = parseInt(searchParams.get("limit") || "50", 10);
    const beforeStr = searchParams.get("before");
    const before = beforeStr ? new Date(beforeStr) : undefined;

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

    console.error("[GET /api/v1/channels/[id]/messages] Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: error.message || "Failed to retrieve channel messages",
        },
      },
      { status: 500 }
    );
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
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "UNAUTHORIZED",
            message: "Authentication required to post messages",
          },
        },
        { status: 401 }
      );
    }

    const { id: channelId } = await params;
    if (!channelId) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "BAD_REQUEST",
            message: "Channel ID parameter is required",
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

    const validatedInput = postCommunityMessageSchema.parse(body);

    const message = await sendChannelMessage(
      authUser.userId,
      channelId,
      validatedInput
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
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Invalid message payload",
            details: error.errors,
          },
        },
        { status: 422 }
      );
    }

    if (error.message?.includes("Unauthorized") || error.message?.includes("reserved for administrative")) {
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

    console.error("[POST /api/v1/channels/[id]/messages] Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: error.message || "Failed to post message",
        },
      },
      { status: 500 }
    );
  }
}
