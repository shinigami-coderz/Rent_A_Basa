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
import { apiUnauthorized, apiInternalError } from "@/server/lib/lib.response";

export async function GET(req: NextRequest) {
  try {
    // Authenticate user
    const authUser = await authenticateRequest(req);
    if (!authUser) {
      return apiUnauthorized("Authentication required to generate direct media upload tokens");
    }

    // Generate cryptographic upload parameters
    const authParams = generateImageKitAuth();

    return NextResponse.json(
      {
        success: true,
        message: "Upload authentication token generated successfully",
        data: authParams,
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("[GET /api/v1/uploads/imagekit-auth] Error:", error);
    return apiInternalError(
      error,
      "Failed to generate upload authentication token"
    );
  }
}
