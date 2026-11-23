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
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "BAD_REQUEST",
            message: "Settlement ID parameter is required",
          },
        },
        { status: 400 }
      );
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
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "NOT_FOUND",
            message: error.message,
          },
        },
        { status: 404 }
      );
    }

    console.error("[GET /api/v1/settlements/[id]/verify] Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: error.message || "Failed to verify settlement integrity",
        },
      },
      { status: 500 }
    );
  }
}
