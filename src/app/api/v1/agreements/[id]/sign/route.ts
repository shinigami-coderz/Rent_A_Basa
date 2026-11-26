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
import { findUserById } from "@/server/db/repositories/repositories.user";
import { signAgreementOnline } from "@/server/services/services.agreement";
import { z } from "zod";
import {
  apiBadRequest,
  apiError,
  apiForbidden,
  apiInternalError,
  apiUnauthorized,
  apiValidationError,
} from "@/server/lib/lib.response";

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
      return apiUnauthorized("Authentication required to sign agreement");
    }

    // Enforce NID verification for signer
    const signer = await findUserById(authUser.userId);
    if (!signer?.nid_verified) {
      return apiForbidden(
        "You must complete National ID (NID) verification before signing a digital tenancy agreement."
      );
    }

    const { id } = await params;
    if (!id) {
      return apiBadRequest("Agreement ID is required");
    }

    const body = await req.json().catch(() => null);
    const validation = signatureSchema.safeParse(body);
    if (!validation.success) {
      return apiValidationError(validation.error, "Invalid signature payload");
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
      return apiForbidden(error.message);
    }

    if (error.message?.includes("already locked")) {
      return apiError(error.message, 409, "CONFLICT");
    }

    console.error("[POST /api/v1/agreements/[id]/sign] Error:", error);
    return apiInternalError(error, "Failed to sign agreement");
  }
}
