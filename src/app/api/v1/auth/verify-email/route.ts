/**
 * Rent_A_Basa - Email Verification Endpoint
 * File: src/app/api/v1/auth/verify-email/route.ts
 *
 * Endpoint: POST /api/v1/auth/verify-email
 * Public endpoint to verify user email address via single-use token.
 *
 * Follows naming convention: foldername.filename.extension
 */

import { NextRequest, NextResponse } from "next/server";
import { verifyEmail } from "@/server/services/services.auth";
import { verifyEmailSchema } from "@/server/validators/validators.auth";
import {
  apiBadRequest,
  apiValidationError,
  apiInternalError,
} from "@/server/lib/lib.response";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    if (!body) {
      return apiBadRequest("Request body must be valid JSON");
    }

    const validation = verifyEmailSchema.safeParse(body);
    if (!validation.success) {
      return apiValidationError(validation.error, "Email verification validation failed");
    }

    const result = await verifyEmail(validation.data.token);

    return NextResponse.json(
      {
        success: true,
        message: result.message,
        data: {
          user: result.user,
        },
      },
      { status: 200 }
    );
  } catch (error: any) {
    if (error.message?.includes("Invalid or expired")) {
      return apiBadRequest(error.message, "INVALID_TOKEN");
    }
    console.error("[POST /api/v1/auth/verify-email] Error:", error);
    return apiInternalError(error, "Failed to verify email address");
  }
}
