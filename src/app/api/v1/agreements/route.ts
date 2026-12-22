/**
 * Rent_A_Basa - Agreements Collection Endpoint
 * File: src/app/api/v1/agreements/route.ts
 *
 * Endpoints:
 *   GET  /api/v1/agreements: List all agreements where current user participates (landlord or tenant).
 *   POST /api/v1/agreements: Initiate a new digital tenancy agreement draft with RFC 8785 canonical hash.
 *
 * Requires authenticated user.
 */

import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/server/lib/lib.auth";
import { extractClientIp } from "@/server/lib/lib.rate-limiter";
import { findUserById } from "@/server/db/repositories/repositories.user";
import {
  initiateAgreementDraft,
  listUserAgreements,
} from "@/server/services/services.agreement";
import { createAgreementDraftSchema } from "@/server/validators/validators.agreement";
import {
  apiBadRequest,
  apiError,
  apiForbidden,
  apiInternalError,
  apiUnauthorized,
  apiValidationError,
} from "@/server/lib/lib.response";

/**
 * Handles GET /api/v1/agreements
 * Returns all active and historical agreements for the authenticated user.
 */
export async function GET(req: NextRequest) {
  try {
    const authUser = await authenticateRequest(req);
    if (!authUser) {
      return apiUnauthorized("Authentication required to view agreements");
    }

    const agreements = await listUserAgreements(authUser.userId);

    return NextResponse.json(
      {
        success: true,
        data: {
          agreements,
        },
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("[GET /api/v1/agreements] Error:", error);
    return apiInternalError(error, "Failed to retrieve agreements");
  }
}

/**
 * Handles POST /api/v1/agreements
 * Initiates a new digital tenancy agreement draft.
 */
export async function POST(req: NextRequest) {
  try {
    // 1. Authenticate user
    const authUser = await authenticateRequest(req);
    if (!authUser) {
      return apiUnauthorized("Authentication required to initiate agreement draft");
    }

    // 2. Parse and validate JSON body
    const body = await req.json().catch(() => null);
    if (!body) {
      return apiBadRequest("Request body must be valid JSON");
    }

    const validationResult = createAgreementDraftSchema.safeParse(body);
    if (!validationResult.success) {
      return apiValidationError(validationResult.error, "Invalid agreement draft terms");
    }

    // 3. Enforce role & NID verification for both contracting parties
    const landlord = await findUserById(validationResult.data.landlordId);
    if (!landlord || landlord.role !== "landlord") {
      return apiForbidden(
        "Designated property owner must be a landlord account."
      );
    }
    if (!landlord.nid_verified) {
      return apiForbidden(
        "Landlord must complete National ID (NID) verification before creating a tenancy agreement."
      );
    }

    const tenant = await findUserById(validationResult.data.tenantId);
    if (!tenant || tenant.role !== "tenant") {
      return apiForbidden(
        "Only tenant accounts can rent a property or enter a tenancy agreement as tenant."
      );
    }
    if (!tenant.nid_verified) {
      return apiForbidden(
        "Tenant must complete National ID (NID) verification before entering into a tenancy agreement."
      );
    }

    // 4. Extract client IP and User-Agent for audit log tracking
    const ipAddress = extractClientIp(req).slice(0, 45);
    const userAgent = req.headers.get("user-agent") || "unknown";

    // 5. Initiate draft via domain service
    const agreement = await initiateAgreementDraft(
      authUser.userId,
      validationResult.data,
      { ipAddress, userAgent }
    );

    return NextResponse.json(
      {
        success: true,
        data: {
          agreement,
        },
      },
      { status: 201 }
    );
  } catch (error: any) {
    if (error.name === "ZodError") {
      return apiValidationError(error, "Invalid agreement draft terms");
    }

    if (error.message?.includes("Unauthorized")) {
      return apiForbidden(error.message);
    }

    if (error.message?.includes("distinct user accounts")) {
      return apiBadRequest(error.message);
    }

    if (error.message?.includes("already have an active or signed rental agreement")) {
      return apiError(error.message, 409, "CONFLICT");
    }

    console.error("[POST /api/v1/agreements] Error:", error);
    return apiInternalError(error, "Failed to initiate agreement draft");
  }
}
