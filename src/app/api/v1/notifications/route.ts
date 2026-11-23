/**
 * Rent_A_Basa - Notifications Route Handler
 * File: src/app/api/v1/notifications/route.ts
 *
 * Description:
 *   Handles fetching paginated notifications for the authenticated user and
 *   dispatching manual or system-level notifications.
 *
 * Endpoints:
 *   GET  /api/v1/notifications - List notifications (with unread count, pagination & status filtering)
 *   POST /api/v1/notifications - Create / queue a new notification
 *
 * Security:
 *   - Requires valid JWT authentication token
 *   - Hard Rule 1 (No money movement: notification alerts only)
 */

import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/server/lib/lib.auth";
import {
  queryNotificationsSchema,
  createNotificationSchema,
} from "@/server/validators/validators.notification";
import * as notificationService from "@/server/services/services.notification";

export async function GET(req: NextRequest) {
  try {
    const auth = await authenticateRequest(req);
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const parseResult = queryNotificationsSchema.safeParse({
      status: searchParams.get("status") || undefined,
      channel: searchParams.get("channel") || undefined,
      limit: searchParams.get("limit") || undefined,
      offset: searchParams.get("offset") || undefined,
    });

    if (!parseResult.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parseResult.error.flatten() },
        { status: 400 }
      );
    }

    const unreadOnly = searchParams.get("unread") === "true";
    const result = await notificationService.getUserNotifications(auth.userId, {
      ...parseResult.data,
      unreadOnly,
    });

    return NextResponse.json(result, { status: 200 });
  } catch (error: any) {
    console.error("[Notifications GET Error]", error);
    return NextResponse.json(
      { error: error?.message || "Internal server error" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await authenticateRequest(req);
    if (!auth) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parseResult = createNotificationSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parseResult.error.flatten() },
        { status: 400 }
      );
    }

    const notification = await notificationService.sendNotification(
      parseResult.data
    );

    return NextResponse.json(
      { message: "Notification queued successfully", notification },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("[Notifications POST Error]", error);
    return NextResponse.json(
      { error: error?.message || "Internal server error" },
      { status: 500 }
    );
  }
}
