/**
 * Rent_A_Basa - Single Message Deletion Endpoint
 * File: src/app/api/v1/messages/[id]/route.ts
 *
 * Description:
 *   Handles DELETE /api/v1/messages/[id] for authors to soft-delete
 *   their channel messages.
 *
 * Follows naming convention: foldername.filename.extension
 */

import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/server/lib/lib.auth";
import { deleteChannelMessage } from "@/server/services/services.community";

/**
 * Handles DELETE /api/v1/messages/[id]
 */
export async function DELETE(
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
            message: "Authentication required to delete message",
          },
        },
        { status: 401 }
      );
    }

    const { id: messageId } = await params;
    if (!messageId) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "BAD_REQUEST",
            message: "Message ID parameter is required",
          },
        },
        { status: 400 }
      );
    }

    await deleteChannelMessage(authUser.userId, messageId);

    return NextResponse.json(
      {
        success: true,
        message: "Message deleted successfully",
      },
      { status: 200 }
    );
  } catch (error: any) {
    if (error.message?.includes("unauthorized") || error.message?.includes("not found")) {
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

    console.error("[DELETE /api/v1/messages/[id]] Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: error.message || "Failed to delete message",
        },
      },
      { status: 500 }
    );
  }
}
