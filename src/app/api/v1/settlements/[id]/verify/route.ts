/**
 * Rent_A_Basa - Verify Settlement Tamper-Evidence Route Handler
 * File: src/app/api/v1/settlements/[id]/verify/route.ts
 *
 * Description:
 *   Handles GET /api/v1/settlements/[id]/verify for cryptographic tamper-evident
 *   verification of settlement balances and items (Hard Rule 9: honest reporting).
 *
 * Follows naming convention: foldername.filename.extension
 */

import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/server/lib/lib.auth";
import { isValidUuid } from "@/server/validators/validators.common";
import { findSettlementById } from "@/server/db/repositories/repositories.settlement";
import { verifySettlementIntegrity } from "@/server/services/services.settlement";
import {
  apiBadRequest,
  apiForbidden,
  apiInternalError,
  apiNotFound,
  apiUnauthorized,
} from "@/server/lib/lib.response";

/**
 * Handles GET /api/v1/settlements/[id]/verify
 * Restricted to settlement participants or admins.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await authenticateRequest(req);
    if (!authUser) {
      return apiUnauthorized("Authentication required to verify settlement integrity");
    }

    const { id: settlementId } = await params;
    if (!settlementId || !isValidUuid(settlementId)) {
      return apiBadRequest("Valid Settlement UUID parameter is required");
    }

    const existing = await findSettlementById(settlementId);
    if (!existing) {
      return apiNotFound(`Settlement with ID '${settlementId}' not found`);
    }

    if (
      authUser.role !== "admin" &&
      authUser.userId !== existing.landlord_id &&
      authUser.userId !== existing.tenant_id
    ) {
      return apiForbidden("Forbidden: Only agreement participants or admins can verify this settlement");
    }

    const verification = await verifySettlementIntegrity(settlementId);

    return NextResponse.json(
      {
        success: true,
        data: {
          isValid: verification.isValid,
          status: verification.status,
          storedHash: verification.storedHash,
          computedHash: verification.computedHash,
          settlement: {
            id: verification.settlement.id,
            agreementId: verification.settlement.agreement_id,
            depositBdt: verification.settlement.deposit_bdt,
            retainedByLandlordBdt: verification.settlement.retained_by_landlord_bdt,
            refundToTenantBdt: verification.settlement.refund_to_tenant_bdt,
            disputedAmountBdt: verification.settlement.disputed_amount_bdt,
            status: verification.settlement.status,
            landlordSignedAt: verification.settlement.landlord_signed_at,
            tenantSignedAt: verification.settlement.tenant_signed_at,
          },
        },
      },
      { status: 200 }
    );
  } catch (error: any) {
    if (error.message?.includes("not found")) {
      return apiNotFound(error.message);
    }

    console.error("[GET /api/v1/settlements/[id]/verify] Error:", error);
    return apiInternalError(error, "Failed to verify settlement integrity");
  }
}
