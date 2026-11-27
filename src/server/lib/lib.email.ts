/**
 * Rent_A_Basa - Outbound Email Dispatch Service (Nodemailer)
 * File: src/server/lib/lib.email.ts
 *
 * Handles sending transactional verification emails, 6-digit verification codes,
 * and one-click verification links via SMTP (e.g. Gmail App Password, SendGrid, etc.).
 */

import nodemailer from "nodemailer";
import { env } from "../config/config.env";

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
      rejectUnauthorized: env.NODE_ENV === "production",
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
    return { ok: true, message: `CONNECTED & AUTHENTICATED OK (${env.SMTP_USER})` };
  } catch (err: any) {
    return { ok: false, message: `AUTHENTICATION FAILED (${err.message})` };
  }
}

/**
 * Dispatches an account email verification message containing both:
 *   1. A 6-digit numeric verification code (for manual entry)
 *   2. A 1-click verification link (like Firebase / modern Auth)
 *
 * @param toEmail - Recipient email address
 * @param recipientName - Recipient display name
 * @param code - 6-digit verification code
 * @param token - Secure hex token for 1-click verification URL
 */
export async function sendVerificationEmail(
  toEmail: string,
  recipientName: string,
  code: string,
  token: string
): Promise<{ success: boolean; error?: string }> {
  const verifyLink = `${env.NEXT_PUBLIC_APP_URL}/api/v1/auth/verify-email?token=${token}`;

  const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Verify your Rent_A_Basa Account</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f3f4f6; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f3f4f6; padding: 40px 20px;">
    <tr>
      <td align="center">
        <table width="100%" max-width="580px" cellpadding="0" cellspacing="0" style="max-width: 580px; background-color: #ffffff; border-radius: 12px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1); overflow: hidden;">
          <!-- Header -->
          <tr>
            <td style="background-color: #1e3a8a; padding: 32px 40px; text-align: center;">
              <h1 style="color: #ffffff; margin: 0; font-size: 26px; font-weight: 700; letter-spacing: -0.5px;">
                Rent_A_Basa
              </h1>
              <p style="color: #93c5fd; margin: 6px 0 0 0; font-size: 14px;">
                Rental Agreement & Deposit Tracker
              </p>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding: 40px;">
              <h2 style="color: #111827; margin: 0 0 16px 0; font-size: 20px; font-weight: 600;">
                Hello, ${recipientName}!
              </h2>
              <p style="color: #4b5563; font-size: 15px; line-height: 24px; margin: 0 0 24px 0;">
                Thank you for creating an account with <strong>Rent_A_Basa</strong>. To complete your registration and secure your tenancy records, please verify your email address.
              </p>

              <!-- Option 1: 6-Digit Code -->
              <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 24px; text-align: center; margin: 24px 0;">
                <p style="color: #64748b; font-size: 13px; font-weight: 600; text-transform: uppercase; margin: 0 0 12px 0; letter-spacing: 0.5px;">
                  Your 6-Digit Verification Code
                </p>
                <div style="font-size: 36px; font-weight: 800; color: #1e3a8a; letter-spacing: 8px; font-family: monospace;">
                  ${code}
                </div>
                <p style="color: #94a3b8; font-size: 12px; margin: 10px 0 0 0;">
                  Code expires in 15 minutes.
                </p>
              </div>

              <!-- Option 2: 1-Click Verification Button -->
              <p style="color: #4b5563; font-size: 14px; text-align: center; margin: 28px 0 16px 0;">
                Or click the button below to verify instantly with one click:
              </p>
              <div style="text-align: center; margin: 20px 0 32px 0;">
                <a href="${verifyLink}" target="_blank" style="display: inline-block; background-color: #2563eb; color: #ffffff; font-size: 16px; font-weight: 600; text-decoration: none; padding: 14px 36px; border-radius: 8px; box-shadow: 0 2px 4px rgba(37, 99, 235, 0.2);">
                  Verify My Email Now
                </a>
              </div>

              <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 32px 0;">

              <p style="color: #9ca3af; font-size: 12px; line-height: 18px; margin: 0;">
                If you did not sign up for Rent_A_Basa, you can safely ignore this email. If the button above doesn't work, copy and paste this link into your browser:<br>
                <a href="${verifyLink}" style="color: #2563eb; word-break: break-all;">${verifyLink}</a>
              </p>
            </td>
          </tr>

          <!-- Footer -->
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
Rent_A_Basa - Verify Your Email Address

Hello, ${recipientName}!

Your 6-Digit Verification Code is: ${code}
(This code expires in 15 minutes)

Or verify instantly by clicking this link:
${verifyLink}

If you did not request this verification, please ignore this email.
`;

  try {
    const isPlaceholder =
      !env.SMTP_USER ||
      env.SMTP_USER.includes("your_email") ||
      env.SMTP_USER.includes("placeholder");

    if (isPlaceholder) {
      console.log(`\n📨 [Email Service - Mock Adapter] Verification email prepared for ${toEmail}:`);
      console.log(`   🔑 Verification Code: ${code}`);
      console.log(`   🔗 Direct Link:       ${verifyLink}\n`);
      return { success: true };
    }

    const transporter = createTransporter();
    await transporter.sendMail({
      from: env.SMTP_FROM,
      to: toEmail,
      subject: `Rent_A_Basa - Your Verification Code is ${code}`,
      text: textContent,
      html: htmlContent,
    });

    console.log(`\n✅ [Email Service] Real email dispatched to ${toEmail} with code ${code}!`);
    return { success: true };
  } catch (error: any) {
    console.error(`\n❌ [Email Service] Failed to send email to ${toEmail}:`, error.message);
    return { success: false, error: error.message };
  }
}
