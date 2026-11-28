/**
 * Rent_A_Basa - Dual-Mode Email Verification Endpoint (Code & 1-Click Link)
 * File: src/app/api/v1/auth/verify-email/route.ts
 *
 * Endpoints:
 *   - GET  /api/v1/auth/verify-email?token=<token>
 *     (Browser 1-Click Link clicked directly from Gmail / email inbox)
 *   - POST /api/v1/auth/verify-email
 *     (Manual 6-Digit Code entry or API token submission)
 */

import { NextRequest, NextResponse } from "next/server";
import { verifyEmail } from "@/server/services/services.auth";
import { verifyEmailSchema } from "@/server/validators/validators.auth";
import { checkRateLimit } from "@/server/lib/lib.rate-limiter";
import {
  apiBadRequest,
  apiValidationError,
  apiInternalError,
} from "@/server/lib/lib.response";

function escapeHtml(unsafe: string): string {
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Handle 1-Click Verification Links from Outbound Emails (GET).
 */
export async function GET(req: NextRequest) {
  const rateLimitResponse = checkRateLimit(req, {
    maxRequests: 15,
    windowSeconds: 60,
    keyPrefix: "auth-verify-email-get",
  });
  if (rateLimitResponse) {
    return rateLimitResponse;
  }

  const { searchParams } = new URL(req.url);
  const rawToken = searchParams.get("token");
  const rawCode = searchParams.get("code");
  const rawEmail = searchParams.get("email") || undefined;

  const queryPayload = rawToken
    ? { token: rawToken }
    : rawCode
    ? { code: rawCode, email: rawEmail }
    : null;

  const securityHeaders = {
    "Content-Type": "text/html; charset=utf-8",
    "Content-Security-Policy":
      "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'",
    "Referrer-Policy": "no-referrer",
  };

  if (!queryPayload) {
    return new NextResponse(
      renderHtmlTemplate(false, "Verification token or code is missing from link."),
      {
        status: 400,
        headers: securityHeaders,
      }
    );
  }

  const validation = verifyEmailSchema.safeParse(queryPayload);
  if (!validation.success) {
    return new NextResponse(
      renderHtmlTemplate(false, "Invalid verification link or code format."),
      {
        status: 400,
        headers: securityHeaders,
      }
    );
  }

  const tokenOrCode =
    "token" in validation.data ? validation.data.token : validation.data.code;
  const email = "email" in validation.data ? validation.data.email : undefined;

  try {
    const result = await verifyEmail(tokenOrCode, email);

    // If client requested JSON (e.g. mobile app or automated client)
    const acceptHeader = req.headers.get("accept") || "";
    if (acceptHeader.includes("application/json")) {
      return NextResponse.json({ success: true, message: result.message, data: { user: result.user } });
    }

    // Return human-friendly verified HTML page
    return new NextResponse(renderHtmlTemplate(true, "Your email address has been successfully verified! You may now log in to Rent_A_Basa."), {
      status: 200,
      headers: securityHeaders,
    });
  } catch (error: any) {
    return new NextResponse(
      renderHtmlTemplate(
        false,
        escapeHtml(
          error.message ||
            "Invalid or expired verification link. Please request a new verification email."
        )
      ),
      {
        status: 400,
        headers: securityHeaders,
      }
    );
  }
}

/**
 * Handle Manual 6-Digit Code Submission or JSON API verification (POST).
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    if (!body) {
      return apiBadRequest("Request body must be valid JSON");
    }

    const validation = verifyEmailSchema.safeParse(body);
    if (!validation.success) {
      return apiValidationError(validation.error, "Email verification validation failed");
    }

    const tokenOrCode = "token" in validation.data ? validation.data.token : validation.data.code;
    const email = "email" in validation.data ? validation.data.email : undefined;

    const rateLimitResponse = checkRateLimit(req, {
      maxRequests: 10,
      windowSeconds: 60,
      keyPrefix: "auth-verify-email-post",
      identifier: email,
    });
    if (rateLimitResponse) {
      return rateLimitResponse;
    }

    const result = await verifyEmail(tokenOrCode, email);

    return NextResponse.json(
      {
        success: true,
        message: result.message,
        data: {
          user: result.user,
        },
      },
      { status: 200 }
    );
  } catch (error: any) {
    if (error.message?.includes("Invalid or expired")) {
      return apiBadRequest(error.message, "INVALID_TOKEN");
    }
    console.error("[POST /api/v1/auth/verify-email] Error:", error);
    return apiInternalError(error, "Failed to verify email address");
  }
}

/**
 * Renders a clean, responsive HTML confirmation page for browser clicks.
 */
function renderHtmlTemplate(isSuccess: boolean, message: string): string {
  const icon = isSuccess ? "✅" : "⚠️";
  const title = isSuccess ? "Email Verified Successfully" : "Verification Failed";
  const titleColor = isSuccess ? "#059669" : "#dc2626";
  const buttonText = isSuccess ? "Proceed to Login" : "Back to Home";
  const buttonLink = isSuccess ? "/login" : "/";

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title} - Rent_A_Basa</title>
  <style>
    body {
      margin: 0;
      padding: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background-color: #f3f4f6;
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
    }
    .card {
      background: white;
      max-width: 480px;
      margin: 20px;
      padding: 40px 32px;
      border-radius: 16px;
      box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1);
      text-align: center;
    }
    .icon {
      font-size: 54px;
      margin-bottom: 16px;
    }
    h1 {
      margin: 0 0 12px;
      font-size: 24px;
      color: ${titleColor};
      font-weight: 700;
    }
    p {
      color: #4b5563;
      font-size: 15px;
      line-height: 1.6;
      margin: 0 0 28px;
    }
    a.button {
      display: inline-block;
      background-color: #2563eb;
      color: white;
      text-decoration: none;
      padding: 12px 32px;
      border-radius: 8px;
      font-weight: 600;
      font-size: 15px;
      transition: background-color 0.2s;
    }
    a.button:hover {
      background-color: #1d4ed8;
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="icon">${icon}</div>
    <h1>${title}</h1>
    <p>${message}</p>
    <a href="${buttonLink}" class="button">${buttonText}</a>
  </div>
</body>
</html>
  `;
}
