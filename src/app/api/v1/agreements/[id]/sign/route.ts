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
import { checkRateLimit, extractClientIp } from "@/server/lib/lib.rate-limiter";
import { isValidUuid } from "@/server/validators/validators.common";
import { z } from "zod";
import {
  apiBadRequest,
  apiError,
  apiForbidden,
  apiInternalError,
  apiUnauthorized,
  apiValidationError,
} from "@/server/lib/lib.response";

const signatureSchema = z
  .object({
    signature: z
      .string()
      .trim()
      .regex(
        /^0x[a-fA-F0-9]{130,132}$/,
        "Signature must be a valid 65-byte ECDSA hex string"
      )
      .optional(),
    useDefaultWallet: z.boolean().optional(),
  })
  .refine((d) => Boolean(d.signature) || d.useDefaultWallet === true, {
    message: "Either a MetaMask signature or useDefaultWallet: true is required",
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

    const rateLimitResponse = checkRateLimit(req, {
      maxRequests: 15,
      windowSeconds: 60,
      keyPrefix: "agreement-sign",
      identifier: authUser.userId,
    });
    if (rateLimitResponse) {
      return rateLimitResponse;
    }

    // Enforce NID verification for signer
    const signer = await findUserById(authUser.userId);
    if (!signer?.nid_verified) {
      return apiForbidden(
        "You must complete National ID (NID) verification before signing a digital tenancy agreement."
      );
    }

    const { id } = await params;
    if (!id || !isValidUuid(id)) {
      return apiBadRequest("Valid Agreement UUID is required");
    }

    const body = await req.json().catch(() => null);
    const validation = signatureSchema.safeParse(body);
    if (!validation.success) {
      return apiValidationError(validation.error, "Invalid signature payload");
    }

    const ipAddress = extractClientIp(req);

    const signedAgreement = await signAgreementOnline(
      authUser.userId,
      id,
      validation.data.useDefaultWallet
        ? "__USE_DEFAULT_WALLET__"
        : validation.data.signature!,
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

    if (
      error.message?.includes("already locked") ||
      error.message?.includes("already been recorded") ||
      error.message?.includes("already have an active or signed rental agreement")
    ) {
      return apiError(error.message, 409, "CONFLICT");
    }

    if (
      error.message?.includes("must be confirmed") ||
      error.message?.includes("Invalid cryptographic signature") ||
      error.message?.includes("connected external wallet")
    ) {
      return apiBadRequest(error.message);
    }

    console.error("[POST /api/v1/agreements/[id]/sign] Error:", error);
    return apiInternalError(error, "Failed to sign agreement");
  }
}
