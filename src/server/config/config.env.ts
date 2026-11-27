/**
 * ==============================================================================
 * Rent_A_Basa - Server Environment Configuration
 * File: src/server/config/config.env.ts
 *
 * Description:
 *   Validates and exports strongly-typed environment variables using Zod.
 *   Ensures fail-fast behavior in production if required secrets are missing,
 *   while providing sensible fallback defaults during local development.
 * ==============================================================================
 */

import { z } from "zod";
import dotenv from "dotenv";
import { FORBIDDEN_MAINNET_CHAIN_IDS, validateTestnet } from "../blockchain/client";

// Load .env file into process.env before parsing
dotenv.config();

/**
 * Environment variable schema definition.
 * All runtime configuration items are declared and validated here.
 */
const envSchema = z.object({
  /**
   * Node execution environment ('development', 'production', or 'test')
   */
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development")
    .describe("Current application runtime environment"),

  /**
   * PostgreSQL database connection URI string
   * Format: postgres://username:password@hostname:port/database_name
   */
  DATABASE_URL: z
    .string()
    .default("postgres://postgres:postgres@localhost:5432/rent_a_basa")
    .describe("PostgreSQL connection string"),

  /**
   * Secret key used to sign and verify short-lived access JWT tokens
   * Must be at least 16 characters long for security compliance.
   */
  JWT_ACCESS_SECRET: z
    .string()
    .min(16, "JWT_ACCESS_SECRET must be at least 16 characters for security")
    .default("dev_jwt_access_secret_key_32_bytes_safe_default!")
    .describe("Secret key for signing access tokens"),

  /**
   * Secret key used to sign and verify long-lived refresh JWT tokens
   */
  JWT_REFRESH_SECRET: z
    .string()
    .min(16, "JWT_REFRESH_SECRET must be at least 16 characters for security")
    .default("dev_jwt_refresh_secret_key_32_bytes_safe_default!")
    .describe("Secret key for signing refresh tokens"),

  /**
   * Dedicated 256-bit symmetric key for AES-256-GCM database field encryption (NID numbers at rest)
   * Must be at least 32 characters long for cryptographic security (Hard Rule 2).
   */
  ENCRYPTION_KEY: z
    .string()
    .min(32, "ENCRYPTION_KEY must be at least 32 characters for AES-256 security")
    .default("dev_encryption_secret_key_32_bytes_safe_default!")
    .describe("Secret key for AES-256-GCM database field encryption"),

  /**
   * Access token time-to-live in minutes (default: 15 minutes)
   */
  JWT_ACCESS_TTL_MINUTES: z.coerce
    .number()
    .positive()
    .default(15)
    .describe("Access token expiration duration in minutes"),

  /**
   * Refresh token time-to-live in days (default: 14 days)
   */
  JWT_REFRESH_TTL_DAYS: z.coerce
    .number()
    .positive()
    .default(14)
    .describe("Refresh token expiration duration in days"),

  /**
   * ImageKit public key for direct client-side uploads (Decision D10)
   */
  IMAGEKIT_PUBLIC_KEY: z
    .string()
    .default("dev_imagekit_public_key")
    .describe("ImageKit public key for client authentication"),

  /**
   * ImageKit private key for server-side signing and management
   */
  IMAGEKIT_PRIVATE_KEY: z
    .string()
    .default("dev_imagekit_private_key")
    .describe("ImageKit private key for server-side token generation"),

  /**
   * ImageKit URL endpoint host for CDN asset delivery
   */
  IMAGEKIT_URL_ENDPOINT: z
    .string()
    .default("https://ik.imagekit.io/rentabasa")
    .describe("ImageKit CDN base URL endpoint"),

  /**
   * Default application timezone for user-facing datetime rendering
   * Database persists timestamps strictly in UTC; UI displays in Asia/Dhaka.
   */
  APP_TIMEZONE: z
    .string()
    .default("Asia/Dhaka")
    .describe("Application display timezone"),

  /**
   * Application server listening port
   */
  PORT: z.coerce
    .number()
    .default(3000)
    .describe("Application port"),

  /**
   * Public base URL for application routing and verification links
   */
  NEXT_PUBLIC_APP_URL: z
    .string()
    .default("http://localhost:3000")
    .describe("Public base URL"),

  /**
   * Target Blockchain Network RPC URL (Ethereum Sepolia Testnet)
   */
  SEPOLIA_RPC_URL: z
    .string()
    .default("https://ethereum-sepolia-rpc.publicnode.com")
    .describe("Sepolia RPC URL"),

  /**
   * Platform Relayer Wallet Private Key for gasless transactions
   */
  RELAYER_PRIVATE_KEY: z
    .string()
    .default("")
    .describe("Relayer private key"),

  /**
   * Target Blockchain Network Chain ID (11155111 for Sepolia, 31337 for Hardhat)
   */
  CHAIN_ID: z.coerce
    .number()
    .default(11155111)
    .refine(
      (id) => !FORBIDDEN_MAINNET_CHAIN_IDS.has(id),
      "CRITICAL SECURITY VIOLATION: Mainnet CHAIN_ID is strictly forbidden by Hard Rule 3"
    )
    .describe("Target blockchain chain ID"),

  /**
   * SMTP Server Host for Email Verification & Notifications
   */
  SMTP_HOST: z
    .string()
    .default("smtp.gmail.com")
    .describe("SMTP server host"),

  /**
   * SMTP Server Port (e.g. 587 for TLS, 465 for SSL)
   */
  SMTP_PORT: z.coerce
    .number()
    .default(587)
    .describe("SMTP server port"),

  /**
   * SMTP Username / Sender Email
   */
  SMTP_USER: z
    .string()
    .default("your_email@gmail.com")
    .describe("SMTP username / email"),

  /**
   * SMTP Password or App-specific Password
   */
  SMTP_PASS: z
    .string()
    .default("your_gmail_app_password_here")
    .describe("SMTP password / app password"),

  /**
   * Sender display name and email address for outbound emails
   */
  SMTP_FROM: z
    .string()
    .default("Rent_A_Basa <no-reply@rentabasa.com>")
    .describe("Outbound email from address"),

  /**
   * Whether to use direct SSL/TLS (true for port 465, false for 587 STARTTLS)
   */
  SMTP_SECURE: z
    .union([z.boolean(), z.string()])
    .transform((val) => val === true || val === "true" || val === "1")
    .default(false)
    .describe("Use direct SSL/TLS"),

  /**
   * Password reset code/link expiration duration in minutes (default: 15 minutes)
   */
  PASSWORD_RESET_TTL_MINUTES: z.coerce
    .number()
    .int()
    .positive()
    .default(15)
    .describe("Password reset token TTL in minutes"),

  /**
   * Retention period in hours before unverified accounts are purged by daily cleanup (default: 24 hours)
   */
  UNVERIFIED_ACCOUNT_RETENTION_HOURS: z.coerce
    .number()
    .int()
    .nonnegative()
    .default(24)
    .describe("Hours before unverified accounts are auto-deleted"),

  /**
   * Enable automatic background cron/scheduler workers on server boot
   */
  JOBS_ENABLED: z
    .union([z.boolean(), z.string()])
    .transform((val) => val !== false && val !== "false" && val !== "0")
    .default(true)
    .describe("Enable background job scheduler"),

  /**
   * Optional bearer secret for authorizing external cron job triggers
   */
  CRON_SECRET: z
    .string()
    .default("")
    .describe("Bearer secret for cron job endpoints"),

  /**
   * Whether to trust X-Forwarded-For proxy headers for client IP extraction
   */
  TRUST_PROXY: z
    .union([z.boolean(), z.string()])
    .transform((val) => val === true || val === "true" || val === "1")
    .default(false)
    .describe("Trust reverse-proxy X-Forwarded-For header"),
});

/**
 * Inferred TypeScript type representing the fully validated environment configuration
 */
export type EnvConfig = z.infer<typeof envSchema>;

/**
 * Safely parses process.env against the Zod schema.
 * In development, missing values fall back to safe local placeholders.
 * In production, any missing/default secrets throw an immediate fatal error.
 */
function parseEnv(): EnvConfig {
  const rawChainId = Number(process.env.CHAIN_ID);
  if (process.env.CHAIN_ID && Number.isFinite(rawChainId)) {
    validateTestnet(rawChainId);
  }

  const result = envSchema.safeParse(process.env);

  if (!result.success) {
    console.error("❌ Environment validation error:", result.error.format());
    throw new Error("Fatal: Critical environment variables are invalid.");
  }

  validateTestnet(result.data.CHAIN_ID);

  if (result.data.NODE_ENV === "production") {
    const requiredSecrets = [
      { key: "JWT_ACCESS_SECRET", minLen: 32 },
      { key: "JWT_REFRESH_SECRET", minLen: 32 },
      { key: "ENCRYPTION_KEY", minLen: 32 },
      { key: "CRON_SECRET", minLen: 16 },
    ] as const;

    for (const { key, minLen } of requiredSecrets) {
      const raw = process.env[key]?.trim() || "";
      if (
        raw.length < minLen ||
        raw.startsWith("dev_") ||
        raw.startsWith("your_")
      ) {
        throw new Error(
          `Fatal: ${key} must be explicitly configured with at least ${minLen} non-placeholder characters in production.`
        );
      }
    }
  }

  return result.data;
}

/**
 * Immutable validated environment configuration instance.
 * Import this throughout server-side modules: `import { env } from "@/server/config/config.env";`
 */
export const env: EnvConfig = parseEnv();
