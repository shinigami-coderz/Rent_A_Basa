/**
 * Rent_A_Basa - ImageKit Direct Upload Authentication Endpoint
 * File: src/app/api/v1/uploads/imagekit-auth/route.ts
 *
 * Endpoint: GET /api/v1/uploads/imagekit-auth
 *
 * Generates an ImageKit cryptographic authentication signature (signature, token, expire)
 * allowing frontend clients to securely upload files directly to ImageKit without proxying
 * heavy media bytes through the server (Decision D10).
 *
 * Requires authenticated user.
 */

import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/server/lib/lib.auth";
import { generateImageKitAuth } from "@/server/services/services.upload";

export async function GET(req: NextRequest) {
  try {
    // Authenticate user
    const authUser = await authenticateRequest(req);
    if (!authUser) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "UNAUTHORIZED",
            message: "Authentication required to generate upload tokens",
          },
        },
        { status: 401 }
      );
    }

    // Generate cryptographic upload parameters
    const authParams = generateImageKitAuth();

    return NextResponse.json(
      {
        success: true,
        data: authParams,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("[GET /api/v1/uploads/imagekit-auth] Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to generate upload authentication token",
        },
      },
      { status: 500 }
    );
  }
}
