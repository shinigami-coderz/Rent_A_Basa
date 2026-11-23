/**
 * Rent_A_Basa - Mark Notifications As Read Route Handler
 * File: src/app/api/v1/notifications/read/route.ts
 *
 * Description:
 *   Handles marking specific or all unread notifications as read.
 *
 * Endpoints:
 *   POST /api/v1/notifications/read - Mark notifications as read
 *
 * Security:
 *   - Requires valid JWT authentication token
 */

import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/server/lib/lib.auth";
import { markNotificationReadSchema } from "@/server/validators/validators.notification";
import * as notificationService from "@/server/services/services.notification";

export async function POST(req: NextRequest) {
  try {
    const auth = await authenticateRequest(req);
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));

    // If notificationIds is provided, validate and mark specific IDs
    if (body.notificationIds && Array.isArray(body.notificationIds)) {
      const parseResult = markNotificationReadSchema.safeParse(body);
      if (!parseResult.success) {
        return NextResponse.json(
          { error: "Validation failed", details: parseResult.error.flatten() },
          { status: 400 }
        );
      }

      const result = await notificationService.markNotificationsRead(
        auth.userId,
        parseResult.data.notificationIds
      );
      return NextResponse.json(
        { message: "Notifications marked as read", ...result },
        { status: 200 }
      );
    }

    // Otherwise, mark all notifications as read for this user
    const result = await notificationService.markAllNotificationsRead(
      auth.userId
    );

    return NextResponse.json(
      { message: "All notifications marked as read", ...result },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("[Notifications Read POST Error]", error);
    return NextResponse.json(
      { error: error?.message || "Internal server error" },
      { status: 500 }
    );
  }
}
