/**
 * ==============================================================================
 * Rent_A_Basa - Core Authentication & Identity Domain Types
 * File: src/server/types/types.auth.ts
 *
 * Description:
 *   Shared TypeScript interfaces for users, sessions, roles, JWT claims,
 *   and audit logging across the server layer.
 * ==============================================================================
 */

/**
 * Permitted user authorization roles in Rent_A_Basa:
 * - 'tenant': Standard renter applying for homes and signing agreements
 * - 'landlord': Property owner managing listings and drafting agreements
 * - 'admin': Platform governance, review revocation, and system oversight
 */
export type UserRole = "tenant" | "landlord" | "admin";

/**
 * Status of the national identity (NID) document verification workflow.
 */
export type NidVerificationStatus = "none" | "pending" | "verified" | "rejected";

/**
 * Represents the complete user record as persisted in the PostgreSQL `users` table.
 * Includes security-sensitive fields like password_hash.
 */
export interface DbUser {
  /** Unique primary key identifier (UUID v4) */
  id: string;

  /** Full human name of the user */
  name: string;

  /** Unique email address */
  email: string;

  /** Contact phone number (in +880 format for Bangladesh) */
  phone: string;

  /** Cryptographically hashed password using bcrypt (cost factor >= 12) */
  password_hash: string;

  /** Assigned user access role */
  role: UserRole;

  /** Pseudonymous EVM public wallet address for cryptographic signatures */
  wallet_address: string;

  /** Unique default EVM wallet address created per profile at registration */
  default_wallet_address?: string | null;

  /** AES-256-GCM encrypted private key for custodial fallback signing when MetaMask is unavailable */
  default_wallet_private_key_encrypted?: Buffer | null;

  /** Active wallet source ('profile_default' or 'metamask') */
  wallet_source?: "profile_default" | "metamask";

  /** Optional ImageKit HTTPS URL for user's profile avatar */
  avatar_url?: string | null;

  /** Legacy verification flag */
  is_verified: boolean;

  /** Flag indicating whether the user's email address has been verified */
  email_verified: boolean;

  /** Timestamp when email verification was confirmed */
  email_verified_at: Date | null;

  /** Opaque secret token generated for email verification confirmation */
  email_verification_token: string | null;

  /** Expiration timestamp for the email verification token */
  email_verification_expires_at: Date | null;

  /** SHA-256 hashed code/token generated for password reset confirmation */
  password_reset_token: string | null;

  /** Expiration timestamp for the password reset token */
  password_reset_expires_at: Date | null;

  /** Monotonic token version incremented on password reset to revoke active access JWTs */
  token_version?: number;

  /** Off-chain secure URL for front photo of National Identity document */
  nid_front_photo_url: string | null;

  /** Off-chain secure URL for back photo of National Identity document */
  nid_back_photo_url: string | null;

  /** Flag indicating whether NID verification is approved */
  nid_verified: boolean;

  /** Timestamp when NID verification was officially approved */
  nid_verified_at: Date | null;

  /** Current lifecycle status of NID verification */
  nid_verification_status: NidVerificationStatus;

  /** Detailed explanation if NID verification was rejected by admin */
  nid_rejection_reason: string | null;

  /** Timestamp when user accepted the mandatory legal onboarding disclaimer */
  disclaimer_accepted_at: Date;

  /** Account creation timestamp (UTC) */
  created_at: Date;

  /** Last account modification timestamp (UTC) */
  updated_at: Date;
}

/**
 * Safe user profile returned to client-side consumers and API responses.
 * Strictly omits the password_hash and internal verification security tokens.
 */
export interface UserWalletLink {
  id: string;
  user_id: string;
  previous_address: string;
  new_address: string;
  default_wallet_address: string | null;
  link_type: "metamask_switch" | "profile_default_restore" | string;
  linked_at: Date;
}

export type SafeUser = Omit<
  DbUser,
  | "password_hash"
  | "email_verification_token"
  | "password_reset_token"
  | "default_wallet_private_key_encrypted"
>;

/**
 * Represents a document verification submission in the `verification_requests` table.
 */
export interface DbVerificationRequest {
  id: string;
  user_id: string;
  verification_type: string;
  nid_number_encrypted: Buffer | null;
  nid_front_photo_url: string;
  nid_back_photo_url: string;
  full_name: string | null;
  date_of_birth: string | null;
  status: "pending" | "verified" | "rejected";
  reviewed_by: string | null;
  reviewed_at: Date | null;
  admin_notes: string | null;
  created_at: Date;
  updated_at: Date;
}

/**
 * Sanitized verification request for administrative reviews and user status views.
 */
export interface SafeVerificationRequest extends Omit<DbVerificationRequest, "nid_number_encrypted"> {
  nid_number_masked?: string | null;
  user_email?: string;
  user_name?: string;
  user_role?: UserRole;
}

/**
 * Represents an active user session in the PostgreSQL `user_sessions` table.
 * Supports refresh token rotation and multi-device sign-in management.
 */
export interface UserSession {
  /** Unique session identifier (UUID v4) */
  id: string;

  /** Foreign key pointing to the authenticated user */
  user_id: string;

  /** SHA-256 hash of the issued refresh token (never store raw tokens) */
  refresh_token_hash: string;

  /** Client User-Agent string for device identification and audit */
  user_agent: string | null;

  /** Client IP address for geographical fraud and anomaly detection */
  ip_address: string | null;

  /** Session expiration timestamp after which refresh token is invalid */
  expires_at: Date;

  /** Session creation timestamp */
  created_at: Date;
}

/**
 * Payload encoded inside the cryptographically signed JWT access token.
 * Attached to incoming HTTP requests via Authorization header or secure cookie.
 */
export interface AuthTokenPayload {
  /** Subject identifier matching the user's primary key ID */
  userId: string;

  /** User email address */
  email: string;

  /** Role for fast RBAC authorization checks without immediate DB lookups */
  role: UserRole;

  /** User's public wallet address for signature cross-referencing */
  walletAddress: string;

  /** Whether the user has completed email verification */
  emailVerified?: boolean;

  /** Whether the user has completed NID verification */
  nidVerified?: boolean;

  /** Monotonic token version for immediate access token revocation */
  tokenVersion?: number;
}

/**
 * Structure representing an entry to be committed to the append-only `audit_logs` table.
 * Required for financial, agreement, and administrative mutation tracking.
 */
export interface AuditLogEntry {
  /** ID of the user performing the action (null for public or system jobs) */
  userId?: string | null;

  /** Unique uppercase action code (e.g. 'AGREEMENT_SIGNED', 'PAYMENT_RECORDED') */
  action: string;

  /** Target domain entity name (e.g. 'agreement', 'payment', 'listing') */
  entityType: string;

  /** Target entity UUID identifier */
  entityId?: string | null;

  /** Structured JSON metadata containing non-sensitive change details */
  payload?: Record<string, unknown> | null;

  /** Client IP address triggering the mutation */
  ipAddress?: string | null;
}
