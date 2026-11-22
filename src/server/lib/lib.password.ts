/**
 * ==============================================================================
 * Rent_A_Basa - Password Cryptographic Utilities
 * File: src/server/lib/lib.password.ts
 *
 * Description:
 *   Provides secure, salted password hashing and timing-safe verification
 *   using `bcryptjs`. Enforces a mandatory work factor (salt rounds = 12)
 *   to guard against brute-force and dictionary attacks.
 * ==============================================================================
 */

import bcrypt from "bcryptjs";

/** Work factor: 12 salt rounds (recommended for production balance between security and latency) */
const SALT_ROUNDS = 12;

/**
 * Hash a plain text password using bcrypt with 12 salt rounds.
 *
 * @param plainPassword - Raw password string to hash
 * @returns Promise resolving to the bcrypt hash string
 */
export async function hashPassword(plainPassword: string): Promise<string> {
  const salt = await bcrypt.genSalt(SALT_ROUNDS);
  return bcrypt.hash(plainPassword, salt);
}

/**
 * Verify a plain text password candidate against a stored bcrypt hash.
 *
 * @param candidatePassword - Raw password supplied by user during login
 * @param hashedPassword - Existing hash stored in the database
 * @returns Promise resolving to true if passwords match, false otherwise
 */
export async function verifyPassword(
  candidatePassword: string,
  hashedPassword: string
): Promise<boolean> {
  return bcrypt.compare(candidatePassword, hashedPassword);
}
