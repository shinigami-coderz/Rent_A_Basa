/**
 * Rent_A_Basa - Tenant Respond to Deduction Claims Route Handler
 * File: src/app/api/v1/deduction-proposals/[id]/respond/route.ts
 *
 * Description:
 *   Handles POST /api/v1/deduction-proposals/[id]/respond for tenants
 *   to accept or dispute proposed damage deductions with counter-evidence.
 *
 * Follows naming convention: foldername.filename.extension
 */

import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/server/lib/lib.auth";
import { respondToDeductions } from "@/server/services/services.settlement";
import { respondDeductionProposalSchema } from "@/server/validators/validators.settlement";

/**
 * Handles POST /api/v1/deduction-proposals/[id]/respond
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
            message: "Authentication required to respond to deductions",
          },
        },
        { status: 401 }
      );
    }

    const { id: proposalId } = await params;
    if (!proposalId) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "BAD_REQUEST",
            message: "Proposal ID parameter is required",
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

    const validatedInput = respondDeductionProposalSchema.parse(body);

    const ipAddress =
      req.headers.get("x-forwarded-for") ||
      req.headers.get("x-real-ip") ||
      undefined;

    const updatedProposal = await respondToDeductions(
      authUser.userId,
      proposalId,
      validatedInput,
      { ipAddress }
    );

    return NextResponse.json(
      {
        success: true,
        data: {
          proposal: updatedProposal,
        },
      },
      { status: 200 }
    );
  } catch (error: any) {
    if (error.name === "ZodError") {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Invalid response payload",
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

    console.error(
      "[POST /api/v1/deduction-proposals/[id]/respond] Error:",
      error
    );
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_SERVER_ERROR",
          message: error.message || "Failed to submit tenant response",
        },
      },
      { status: 500 }
    );
  }
}
