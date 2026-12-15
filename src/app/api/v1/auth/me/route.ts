/**
 * Rent_A_Basa - Current Authenticated User Route Handler
 * 
 * Endpoint: GET /api/v1/auth/me
 * 
 * Returns the currently authenticated user's profile:
 * 1. Checks Authorization header Bearer token or HttpOnly rent_a_basa_access_token cookie.
 * 2. Cryptographically verifies JWT access token with jose (HS256).
 * 3. Fetches user by ID from PostgreSQL repository.
 * 4. Returns 200 OK with SafeUser (no password hash).
 */

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { authenticateRequest } from "@/server/lib/lib.auth";
import {
  findUserById,
  toSafeUser,
  updateUserProfile,
  ensureDefaultWalletForUser,
  findWalletLinksByUserId,
} from "@/server/db/repositories/repositories.user";
import { recordAuditLog } from "@/server/db/repositories/repositories.audit";
import { trustedMediaUrl } from "@/server/validators/validators.common";
import {
  apiBadRequest,
  apiUnauthorized,
  apiValidationError,
  apiInternalError,
} from "@/server/lib/lib.response";

export async function GET(req: NextRequest) {
  try {
    const authUser = await authenticateRequest(req);
    if (!authUser) {
      return apiUnauthorized("Authentication required or session revoked");
    }

    // Ensure legacy accounts also have a profile default wallet, then return profile + wallet links
    const { user: ensuredUser } = await ensureDefaultWalletForUser(authUser.userId);
    const walletLinks = await findWalletLinksByUserId(authUser.userId);

    return NextResponse.json(
      {
        success: true,
        message: "Authenticated user profile retrieved successfully",
        data: {
          user: toSafeUser(ensuredUser),
          walletLinks,
        },
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("[GET /api/v1/auth/me] Error:", error);
    return apiInternalError(
      error,
      "Failed to retrieve current user profile"
    );
  }
}

const updateProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name cannot exceed 100 characters")
    .optional(),
  phone: z
    .string()
    .trim()
    .regex(
      /^(?:\+?880|0)?1[3-9]\d{8}$/,
      "Invalid Bangladeshi phone number (e.g. +8801712345678 or 01712345678)"
    )
    .optional(),
  avatarUrl: z
    .union([
      trustedMediaUrl("Avatar URL must be a valid HTTPS ImageKit URL"),
      z.null(),
    ])
    .optional(),
  walletAddress: z
    .string()
    .trim()
    .regex(/^0x[a-fA-F0-9]{40}$/, "Invalid Ethereum wallet address")
    .optional(),
  useDefaultWallet: z.literal(true).optional(),
});

export async function PATCH(req: NextRequest) {
  try {
    const authUser = await authenticateRequest(req);
    if (!authUser) {
      return apiUnauthorized("Authentication required to update profile");
    }

    const body = await req.json().catch(() => null);
    if (!body) {
      return apiBadRequest("Request body must be valid JSON");
    }

    const validation = updateProfileSchema.safeParse(body);
    if (!validation.success) {
      return apiValidationError(validation.error, "Invalid profile update payload", 422);
    }

    let nextWalletAddress = validation.data.walletAddress;
    if (validation.data.useDefaultWallet) {
      const ensured = await ensureDefaultWalletForUser(authUser.userId);
      nextWalletAddress = ensured.defaultWalletAddress;
    }

    const updated = await updateUserProfile(authUser.userId, {
      name: validation.data.name,
      phone: validation.data.phone,
      avatarUrl: validation.data.avatarUrl,
      walletAddress: nextWalletAddress,
    });
    if (!updated) {
      return apiUnauthorized("User account no longer exists");
    }

    const walletLinks = await findWalletLinksByUserId(authUser.userId);

    await recordAuditLog({
      userId: authUser.userId,
      action: nextWalletAddress ? "WALLET_SWITCHED" : "PROFILE_UPDATED",
      entityType: "user",
      entityId: authUser.userId,
      payload: {
        updatedFields: Object.keys(validation.data),
        ...(nextWalletAddress ? { activeWalletAddress: updated.wallet_address, walletSource: updated.wallet_source } : {}),
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: "Profile updated successfully",
        data: {
          user: toSafeUser(updated),
          walletLinks,
        },
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    console.error("[PATCH /api/v1/auth/me] Error:", error);
    return apiInternalError(error, "Failed to update user profile");
  }
}
