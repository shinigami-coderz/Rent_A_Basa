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
import { verifySettlementIntegrity } from "@/server/services/services.settlement";
import {
  apiBadRequest,
  apiInternalError,
  apiNotFound,
} from "@/server/lib/lib.response";

/**
 * Handles GET /api/v1/settlements/[id]/verify
 * Public verification endpoint.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: settlementId } = await params;
    if (!settlementId) {
      return apiBadRequest("Settlement ID parameter is required");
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
