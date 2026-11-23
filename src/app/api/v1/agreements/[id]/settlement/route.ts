/**
 * Rent_A_Basa - Move-Out Settlement & Deductions Route Handler
 * File: src/app/api/v1/agreements/[id]/settlement/route.ts
 *
 * Description:
 *   Handles:
 *     - GET: Retrieves current deduction proposal and final settlement (if generated).
 *     - POST: Landlord submits a move-out deduction proposal with itemized damage claims.
 *
 * Rules:
 *   - Hard Rule 1 (No money movement): Evidence and accounting only.
 *   - Only agreement participants can view settlements.
 *   - Only the landlord can propose move-out deductions.
 *
 * Follows naming convention: foldername.filename.extension
 */

import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/server/lib/lib.auth";
import {
  proposeDeductions,
  getSettlementForAgreement,
  getProposalForAgreement,
} from "@/server/services/services.settlement";
import { createDeductionProposalSchema } from "@/server/validators/validators.settlement";

/**
 * Handles GET /api/v1/agreements/[id]/settlement
 * Returns latest deduction proposal and final settlement for the agreement.
 */
export async function GET(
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
            message: "Authentication required to view settlement records",
          },
        },
        { status: 401 }
      );
    }

    const { id: agreementId } = await params;
    if (!agreementId) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "BAD_REQUEST",
            message: "Agreement ID parameter is required",
          },
        },
        { status: 400 }
      );
    }

    const proposal = await getProposalForAgreement(
      authUser.userId,
      agreementId
    );
    const settlement = await getSettlementForAgreement(
      authUser.userId,
      agreementId
    );

    return NextResponse.json(
      {
        success: true,
        data: {
          agreementId,
          proposal,
          settlement,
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

    console.error("[GET /api/v1/agreements/[id]/settlement] Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: error.message || "Failed to retrieve settlement records",
        },
      },
      { status: 500 }
    );
  }
}

/**
 * Handles POST /api/v1/agreements/[id]/settlement
 * Landlord proposes itemized move-out deductions.
 */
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
            message: "Authentication required to propose move-out deductions",
          },
        },
        { status: 401 }
      );
    }

    const { id: agreementId } = await params;
    if (!agreementId) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "BAD_REQUEST",
            message: "Agreement ID parameter is required",
          },
        },
        { status: 400 }
      );
    }

    const body = await req.json().catch(() => null);
    if (!body) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "BAD_REQUEST",
            message: "Request body is required",
          },
        },
        { status: 400 }
      );
    }

    const validatedInput = createDeductionProposalSchema.parse(body);

    const ipAddress =
      req.headers.get("x-forwarded-for") ||
      req.headers.get("x-real-ip") ||
      undefined;
    const userAgent = req.headers.get("user-agent") || undefined;

    const createdProposal = await proposeDeductions(
      authUser.userId,
      agreementId,
      validatedInput,
      { ipAddress, userAgent }
    );

    return NextResponse.json(
      {
        success: true,
        data: {
          proposal: createdProposal,
        },
      },
      { status: 201 }
    );
  } catch (error: any) {
    if (error.name === "ZodError") {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Invalid deduction proposal payload",
            details: error.errors,
          },
        },
        { status: 422 }
      );
    }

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

    if (error.message?.includes("cannot exceed the security deposit")) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "DEPOSIT_EXCEEDED",
            message: error.message,
          },
        },
        { status: 400 }
      );
    }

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

    console.error("[POST /api/v1/agreements/[id]/settlement] Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: error.message || "Failed to submit deduction proposal",
        },
      },
      { status: 500 }
    );
  }
}
