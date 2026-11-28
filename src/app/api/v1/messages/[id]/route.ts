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
import { isValidUuid } from "@/server/validators/validators.common";
import { deleteChannelMessage } from "@/server/services/services.community";
import {
  apiBadRequest,
  apiForbidden,
  apiInternalError,
  apiUnauthorized,
} from "@/server/lib/lib.response";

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
      return apiUnauthorized("Authentication required to delete message");
    }

    const { id: messageId } = await params;
    if (!messageId || !isValidUuid(messageId)) {
      return apiBadRequest("Valid Message UUID parameter is required");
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
      return apiForbidden(error.message);
    }

    console.error("[DELETE /api/v1/messages/[id]] Error:", error);
    return apiInternalError(error, "Failed to delete message");
  }
}
