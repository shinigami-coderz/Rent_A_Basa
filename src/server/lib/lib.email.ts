/**
 * Rent_A_Basa - Outbound Email Dispatch Service (Nodemailer)
 * File: src/server/lib/lib.email.ts
 *
 * Handles sending transactional verification emails and password reset emails
 * containing both 6-digit codes and 1-click links via SMTP.
 */

import nodemailer from "nodemailer";
import { env } from "../config/config.env";

interface ActionEmailConfig {
  toEmail: string;
  recipientName: string;
  code: string;
  actionUrl: string;
  subject: string;
  headline: string;
  introText: string;
  codeLabel: string;
  buttonLabel: string;
  expiryMinutes: number;
  ignoreNotice: string;
  accentHex: string;
}

/**
 * Escapes HTML special characters to prevent markup injection in email templates.
 */
function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Creates and configures the Nodemailer SMTP transporter.
 * Automatically handles Gmail app passwords and port 465/587 TLS negotiation.
 */
export function createTransporter() {
  const isGmail =
    env.SMTP_HOST.toLowerCase().includes("gmail") ||
    env.SMTP_USER.toLowerCase().endsWith("@gmail.com");

  const cleanPass = env.SMTP_PASS?.replace(/\s+/g, "");

  if (isGmail) {
    return nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: env.SMTP_USER,
        pass: cleanPass,
      },
    });
  }

  const isPort465 = Number(env.SMTP_PORT) === 465;
  const isSecure = isPort465 || env.SMTP_SECURE === true;

  return nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: Number(env.SMTP_PORT) || 587,
    secure: isSecure,
    auth: {
      user: env.SMTP_USER,
      pass: cleanPass,
    },
    tls: {
      rejectUnauthorized: true,
    },
  });
}

/**
 * Validates the SMTP configuration against the live email server.
 */
export async function verifySmtpConnection(): Promise<{ ok: boolean; message: string }> {
  const isPlaceholder =
    !env.SMTP_USER ||
    env.SMTP_USER.includes("your_email") ||
    env.SMTP_USER.includes("placeholder");

  if (isPlaceholder) {
    return { ok: true, message: "SIMULATED DEV MODE OK (Placeholder credentials)" };
  }

  try {
    const transporter = createTransporter();
    await transporter.verify();
    return { ok: true, message: "CONNECTED & AUTHENTICATED OK" };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return { ok: false, message: `AUTHENTICATION FAILED (${message})` };
  }
}

/**
 * Shared transactional email builder & sender for 6-digit code + 1-click link flows.
 */
async function dispatchActionCodeEmail(
  cfg: ActionEmailConfig
): Promise<{ success: boolean; error?: string }> {
  const safeName = escapeHtml(cfg.recipientName);
  const safeCode = escapeHtml(cfg.code);
  const safeUrl = escapeHtml(cfg.actionUrl);

  const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(cfg.subject)}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f3f4f6; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f3f4f6; padding: 40px 20px;">
    <tr>
      <td align="center">
        <table width="100%" max-width="580px" cellpadding="0" cellspacing="0" style="max-width: 580px; background-color: #ffffff; border-radius: 12px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1); overflow: hidden;">
          <tr>
            <td style="background-color: #1e3a8a; padding: 32px 40px; text-align: center;">
              <h1 style="color: #ffffff; margin: 0; font-size: 26px; font-weight: 700; letter-spacing: -0.5px;">
                Rent_A_Basa
              </h1>
              <p style="color: #93c5fd; margin: 6px 0 0 0; font-size: 14px;">
                Rental Agreement &amp; Deposit Tracker
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding: 40px;">
              <h2 style="color: #111827; margin: 0 0 16px 0; font-size: 20px; font-weight: 600;">
                ${escapeHtml(cfg.headline)}, ${safeName}!
              </h2>
              <p style="color: #4b5563; font-size: 15px; line-height: 24px; margin: 0 0 24px 0;">
                ${escapeHtml(cfg.introText)}
              </p>
              <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 24px; text-align: center; margin: 24px 0;">
                <p style="color: #64748b; font-size: 13px; font-weight: 600; text-transform: uppercase; margin: 0 0 12px 0; letter-spacing: 0.5px;">
                  ${escapeHtml(cfg.codeLabel)}
                </p>
                <div style="font-size: 36px; font-weight: 800; color: ${cfg.accentHex}; letter-spacing: 8px; font-family: monospace;">
                  ${safeCode}
                </div>
                <p style="color: #94a3b8; font-size: 12px; margin: 10px 0 0 0;">
                  Code expires in ${cfg.expiryMinutes} minutes.
                </p>
              </div>
              <p style="color: #4b5563; font-size: 14px; text-align: center; margin: 28px 0 16px 0;">
                Or click the button below to continue instantly:
              </p>
              <div style="text-align: center; margin: 20px 0 32px 0;">
                <a href="${safeUrl}" target="_blank" style="display: inline-block; background-color: ${cfg.accentHex}; color: #ffffff; font-size: 16px; font-weight: 600; text-decoration: none; padding: 14px 36px; border-radius: 8px;">
                  ${escapeHtml(cfg.buttonLabel)}
                </a>
              </div>
              <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 32px 0;">
              <p style="color: #9ca3af; font-size: 12px; line-height: 18px; margin: 0;">
                ${escapeHtml(cfg.ignoreNotice)} If the button above doesn't work, copy and paste this link into your browser:<br>
                <a href="${safeUrl}" style="color: ${cfg.accentHex}; word-break: break-all;">${safeUrl}</a>
              </p>
            </td>
          </tr>
          <tr>
            <td style="background-color: #f9fafb; padding: 20px 40px; text-align: center; border-top: 1px solid #e5e7eb;">
              <p style="color: #6b7280; font-size: 12px; margin: 0;">
                &copy; ${new Date().getFullYear()} Rent_A_Basa. All rights reserved.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`;

  const textContent = `
Rent_A_Basa - ${cfg.subject}

${cfg.headline}, ${cfg.recipientName}!
${cfg.introText}

${cfg.codeLabel}: ${cfg.code}
(Expires in ${cfg.expiryMinutes} minutes)

Or continue via this link:
${cfg.actionUrl}

${cfg.ignoreNotice}
`;

  try {
    const isPlaceholder =
      !env.SMTP_USER ||
      env.SMTP_USER.includes("your_email") ||
      env.SMTP_USER.includes("placeholder");

    if (isPlaceholder) {
      if (env.NODE_ENV !== "test") {
        console.log("[Email Service - Mock Adapter] Email prepared (SMTP credentials are placeholders).");
      }
      return { success: true };
    }

    const transporter = createTransporter();
    await transporter.sendMail({
      from: env.SMTP_FROM,
      to: cfg.toEmail,
      subject: cfg.subject,
      text: textContent,
      html: htmlContent,
    });

    console.log("[Email Service] Transactional email dispatched successfully.");
    return { success: true };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("[Email Service] Failed to dispatch email:", message);
    return { success: false, error: message };
  }
}

/**
 * Dispatches an account email verification message containing both:
 *   1. A 6-digit numeric verification code (for manual entry)
 *   2. A 1-click verification link
 */
export async function sendVerificationEmail(
  toEmail: string,
  recipientName: string,
  code: string,
  token: string
): Promise<{ success: boolean; error?: string }> {
  const verifyLink = `${env.NEXT_PUBLIC_APP_URL}/api/v1/auth/verify-email?token=${token}`;
  return dispatchActionCodeEmail({
    toEmail,
    recipientName,
    code,
    actionUrl: verifyLink,
    subject: `Rent_A_Basa - Your Verification Code is ${code}`,
    headline: "Hello",
    introText:
      "Thank you for creating an account with Rent_A_Basa. To complete your registration and secure your tenancy records, please verify your email address.",
    codeLabel: "Your 6-Digit Verification Code",
    buttonLabel: "Verify My Email Now",
    expiryMinutes: 15,
    ignoreNotice: "If you did not sign up for Rent_A_Basa, you can safely ignore this email.",
    accentHex: "#2563eb",
  });
}

/**
 * Dispatches a password reset email containing both:
 *   1. A 6-digit numeric reset code (for API / form entry)
 *   2. A 1-click browser password reset link
 */
export async function sendPasswordResetEmail(
  toEmail: string,
  recipientName: string,
  code: string,
  token: string
): Promise<{ success: boolean; error?: string }> {
  const resetLink = `${env.NEXT_PUBLIC_APP_URL}/api/v1/auth/reset-password?token=${token}`;
  return dispatchActionCodeEmail({
    toEmail,
    recipientName,
    code,
    actionUrl: resetLink,
    subject: `Rent_A_Basa - Password Reset Code is ${code}`,
    headline: "Password Reset Request",
    introText:
      "We received a request to reset the password for your Rent_A_Basa account. Use the 6-digit code below or click the button to set a new password.",
    codeLabel: "Your 6-Digit Password Reset Code",
    buttonLabel: "Reset My Password",
    expiryMinutes: env.PASSWORD_RESET_TTL_MINUTES,
    ignoreNotice:
      "If you did not request a password reset, you can safely ignore this email and your password will remain unchanged.",
    accentHex: "#0e6b57",
  });
}

/**
 * Dispatches a general domain notification email (reminders, contract updates, settlement alerts).
 */
export async function sendNotificationEmail(
  toEmail: string,
  subject: string,
  bodyText: string
): Promise<{ success: boolean; error?: string }> {
  const safeSubject = subject.replace(/[\r\n]+/g, " ").trim().slice(0, 200);
  const safeBodyHtml = escapeHtml(bodyText).replace(/\n/g, "<br>");

  try {
    const isPlaceholder =
      !env.SMTP_USER ||
      env.SMTP_USER.includes("your_email") ||
      env.SMTP_USER.includes("placeholder");

    if (isPlaceholder) {
      if (env.NODE_ENV !== "test") {
        console.log("[Email Service - Mock Adapter] Notification email prepared (SMTP credentials are placeholders).");
      }
      return { success: true };
    }

    const transporter = createTransporter();
    await transporter.sendMail({
      from: env.SMTP_FROM,
      to: toEmail,
      subject: safeSubject,
      text: bodyText,
      html: `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#111827;">${safeBodyHtml}</div>`,
    });

    return { success: true };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("[Email Service] Failed to dispatch notification email:", message);
    return { success: false, error: message };
  }
}
