/**
 * Rent_A_Basa - Dual-Mode Password Reset Endpoint (1-Click Link Form & JSON API)
 * File: src/app/api/v1/auth/reset-password/route.ts
 *
 * Endpoints:
 *   - GET  /api/v1/auth/reset-password?token=<token>
 *     (Browser password reset page opened from the 1-click email link)
 *   - POST /api/v1/auth/reset-password
 *     (Accepts 6-digit code + optional email + newPassword OR token + newPassword)
 */

import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  resetPassword,
  validatePasswordResetToken,
} from "@/server/services/services.auth";
import { resetPasswordSchema } from "@/server/validators/validators.auth";
import { checkRateLimit, extractClientIp } from "@/server/lib/lib.rate-limiter";
import {
  apiBadRequest,
  apiValidationError,
  apiInternalError,
} from "@/server/lib/lib.response";

/**
 * Renders the browser password reset form when clicking the email link (GET).
 */
export async function GET(req: NextRequest) {
  const rateLimitResponse = checkRateLimit(req, {
    maxRequests: 15,
    windowSeconds: 60,
    keyPrefix: "auth-reset-password-get",
  });
  if (rateLimitResponse) {
    return rateLimitResponse;
  }

  const { searchParams } = new URL(req.url);
  const token = searchParams.get("token")?.trim();
  const nonce = crypto.randomBytes(16).toString("base64");
  const securityHeaders = {
    "Content-Type": "text/html; charset=utf-8",
    "Content-Security-Policy": `default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-${nonce}'; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'`,
    "Referrer-Policy": "no-referrer",
  };

  if (!token || !/^[a-fA-F0-9]{12,128}$/.test(token)) {
    return new NextResponse(
      renderResetHtml(false, "Reset token is missing or invalid.", nonce),
      {
        status: 400,
        headers: securityHeaders,
      }
    );
  }

  try {
    const isValid = await validatePasswordResetToken(token);
    if (!isValid) {
      return new NextResponse(
        renderResetHtml(
          false,
          "This password reset link is invalid or has expired. Please request a new one.",
          nonce
        ),
        {
          status: 400,
          headers: securityHeaders,
        }
      );
    }

    return new NextResponse(
      renderResetHtml(true, "Enter a strong new password for your Rent_A_Basa account.", nonce),
      {
        status: 200,
        headers: securityHeaders,
      }
    );
  } catch (error) {
    console.error("[GET /api/v1/auth/reset-password] Error:", error);
    return new NextResponse(
      renderResetHtml(false, "Unable to validate reset link right now. Please try again later.", nonce),
      {
        status: 500,
        headers: securityHeaders,
      }
    );
  }
}

/**
 * Completes the password reset using 6-digit code or 1-click link token (POST).
 */
export async function POST(req: NextRequest) {
  try {
    // Enforce rate limiting (SEC-06: max 5 reset attempts per minute per IP)
    const rateLimitResponse = checkRateLimit(req, {
      maxRequests: 5,
      windowSeconds: 60,
      keyPrefix: "auth-reset-password",
    });
    if (rateLimitResponse) {
      return rateLimitResponse;
    }

    const body = await req.json().catch(() => null);
    if (!body) {
      return apiBadRequest("Request body must be valid JSON");
    }

    const validation = resetPasswordSchema.safeParse(body);
    if (!validation.success) {
      return apiValidationError(
        validation.error,
        "Password reset validation failed",
        422
      );
    }

    const tokenOrCode =
      "token" in validation.data ? validation.data.token : validation.data.code;
    const email =
      "email" in validation.data ? validation.data.email : undefined;

    if (email) {
      const accountLimit = checkRateLimit(req, {
        maxRequests: 5,
        windowSeconds: 60,
        keyPrefix: "auth-reset-password-account",
        identifier: email,
      });
      if (accountLimit) {
        return accountLimit;
      }
    }

    const ipAddress = extractClientIp(req);

    const result = await resetPassword(
      tokenOrCode,
      validation.data.newPassword,
      email,
      { ipAddress }
    );

    return NextResponse.json(
      {
        success: true,
        message: result.message,
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "";
    if (message.includes("Invalid or expired")) {
      return apiBadRequest(message, "INVALID_RESET_TOKEN");
    }
    console.error("[POST /api/v1/auth/reset-password] Error:", error);
    return apiInternalError(error, "Failed to reset password");
  }
}

/**
 * Renders a self-contained HTML password reset form or error card.
 * Reads the token directly from `window.location.search` to avoid HTML template reflection.
 */
function renderResetHtml(showForm: boolean, message: string, nonce: string = ""): string {
  const formBlock = showForm
    ? `
      <form id="resetForm" style="text-align: left;">
        <label style="display:block;font-size:12px;font-weight:600;color:#374151;margin-bottom:6px;text-transform:uppercase;">New Password</label>
        <input id="newPassword" type="password" required minlength="8" placeholder="At least 8 chars, 1 uppercase, 1 number"
          style="width:100%;box-sizing:border-box;padding:11px 14px;border:1px solid #d1d5db;border-radius:8px;margin-bottom:14px;font-size:14px;" />
        <label style="display:block;font-size:12px;font-weight:600;color:#374151;margin-bottom:6px;text-transform:uppercase;">Confirm New Password</label>
        <input id="confirmPassword" type="password" required minlength="8" placeholder="Re-enter new password"
          style="width:100%;box-sizing:border-box;padding:11px 14px;border:1px solid #d1d5db;border-radius:8px;margin-bottom:18px;font-size:14px;" />
        <div id="statusMsg" style="font-size:13px;margin-bottom:14px;display:none;"></div>
        <button id="submitBtn" type="submit"
          style="width:100%;background:#0e6b57;color:#fff;border:none;padding:13px;border-radius:8px;font-size:15px;font-weight:600;cursor:pointer;">
          Update Password
        </button>
      </form>
      <script nonce="${nonce}">
        document.getElementById("resetForm").addEventListener("submit", async function (e) {
          e.preventDefault();
          const status = document.getElementById("statusMsg");
          const btn = document.getElementById("submitBtn");
          const pw = document.getElementById("newPassword").value;
          const confirmPw = document.getElementById("confirmPassword").value;
          if (pw !== confirmPw) {
            status.style.display = "block";
            status.style.color = "#dc2626";
            status.textContent = "Passwords do not match.";
            return;
          }
          const token = new URLSearchParams(window.location.search).get("token") || "";
          btn.disabled = true;
          btn.textContent = "Updating...";
          try {
            const res = await fetch("/api/v1/auth/reset-password", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ token, newPassword: pw })
            });
            const data = await res.json();
            status.style.display = "block";
            if (res.ok && data.success) {
              status.style.color = "#059669";
              status.textContent = data.message;
              document.getElementById("resetForm").reset();
              setTimeout(() => { window.location.href = "/login"; }, 1800);
            } else {
              status.style.color = "#dc2626";
              status.textContent = (data.error && data.error.message) || data.message || "Reset failed.";
            }
          } catch (err) {
            status.style.display = "block";
            status.style.color = "#dc2626";
            status.textContent = "Network error while resetting password.";
          } finally {
            btn.disabled = false;
            btn.textContent = "Update Password";
          }
        });
      </script>`
    : `<a href="/login" style="display:inline-block;background:#0e6b57;color:#fff;text-decoration:none;padding:12px 28px;border-radius:8px;font-weight:600;font-size:14px;">Back to Login</a>`;

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Reset Password - Rent_A_Basa</title>
</head>
<body style="margin:0;padding:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;background:#f3f4f6;display:flex;align-items:center;justify-content:center;min-height:100vh;">
  <div style="background:#fff;max-width:440px;width:100%;margin:20px;padding:36px 28px;border-radius:16px;box-shadow:0 10px 25px -5px rgba(0,0,0,0.1);text-align:center;">
    <h1 style="margin:0 0 10px;font-size:22px;color:#111827;font-weight:700;">${showForm ? "Reset Your Password" : "Invalid Reset Link"}</h1>
    <p style="color:#4b5563;font-size:14px;line-height:1.6;margin:0 0 24px;">${message}</p>
    ${formBlock}
  </div>
</body>
</html>`;
}
