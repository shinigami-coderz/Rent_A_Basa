/**
 * Rent_A_Basa - Agreement Digital Signing Endpoint
 * File: src/app/api/v1/agreements/[id]/sign/route.ts
 *
 * Endpoint: POST /api/v1/agreements/[id]/sign
 *
 * Records an online digital cryptographic signature (EIP-712 structured data)
 * for the authenticated landlord or tenant. When both parties have signed,
 * locks the agreement and seals the canonical RFC 8785 hash (Hard Rule 6).
 */

import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/server/lib/lib.auth";
import { signAgreementOnline } from "@/server/services/services.agreement";
import { z } from "zod";

const signatureSchema = z.object({
  signature: z.string().min(10, "Cryptographic signature string is required"),
});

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
            message: "Authentication required to sign agreement",
          },
        },
        { status: 401 }
      );
    }

    const { id } = await params;
    if (!id) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "BAD_REQUEST",
            message: "Agreement ID is required",
          },
        },
        { status: 400 }
      );
    }

    const body = await req.json().catch(() => null);
    const validation = signatureSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Invalid signature payload",
            details: validation.error.flatten().fieldErrors,
          },
        },
        { status: 422 }
      );
    }

    const forwardedFor = req.headers.get("x-forwarded-for");
    const ipAddress = forwardedFor ? forwardedFor.split(",")[0].trim() : "127.0.0.1";

    const signedAgreement = await signAgreementOnline(
      authUser.userId,
      id,
      validation.data.signature,
      { ipAddress }
    );

    return NextResponse.json(
      {
        success: true,
        data: {
          agreement: signedAgreement,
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

    if (error.message?.includes("already locked")) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "CONFLICT",
            message: error.message,
          },
        },
        { status: 409 }
      );
    }

    console.error("[POST /api/v1/agreements/[id]/sign] Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: error.message || "Failed to sign agreement",
        },
      },
      { status: 500 }
    );
  }
}
