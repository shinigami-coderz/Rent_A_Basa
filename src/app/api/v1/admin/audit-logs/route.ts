/**
 * Rent_A_Basa - Admin Audit Logs Endpoint
 * File: src/app/api/v1/admin/audit-logs/route.ts
 *
 * Description:
 *   Retrieves paginated, immutable audit logs across system actions.
 *
 * Security:
 *   - Strictly restricted to authenticated Administrators (role: 'admin').
 *
 * Follows naming convention: foldername.filename.extension
 */

import { NextRequest, NextResponse } from "next/server";
import { authenticateRequest } from "@/server/lib/lib.auth";
import { queryAuditLogsSchema } from "@/server/validators/validators.audit";
import * as auditRepo from "@/server/db/repositories/repositories.audit";
import {
  apiForbidden,
  apiInternalError,
  apiUnauthorized,
  apiValidationError,
} from "@/server/lib/lib.response";

export async function GET(req: NextRequest) {
  try {
    const auth = await authenticateRequest(req);
    if (!auth) {
      return apiUnauthorized("Authentication required to view audit logs");
    }

    if (auth.role !== "admin") {
      return apiForbidden("Forbidden: Administrator privileges required");
    }

    const { searchParams } = new URL(req.url);
    const parseResult = queryAuditLogsSchema.safeParse({
      userId: searchParams.get("userId") || undefined,
      entityType: searchParams.get("entityType") || undefined,
      entityId: searchParams.get("entityId") || undefined,
      action: searchParams.get("action") || undefined,
      limit: searchParams.get("limit") || undefined,
      offset: searchParams.get("offset") || undefined,
    });

    if (!parseResult.success) {
      return apiValidationError(parseResult.error, "Validation failed", 400);
    }

    const result = await auditRepo.findAuditLogs(parseResult.data);

    return NextResponse.json(result, { status: 200 });
  } catch (error: any) {
    console.error("[Admin Audit Logs GET Error]", error);
    return apiInternalError(error, "Internal server error");
  }
}
