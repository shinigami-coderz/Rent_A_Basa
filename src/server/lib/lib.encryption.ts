/**
 * Rent_A_Basa - AES-256 Field Encryption Utility
 * File: src/server/lib/lib.encryption.ts
 *
 * Description:
 *   Provides authenticated AES-256-GCM encryption for sensitive PII data stored at rest
 *   (e.g., National Identity Document numbers in PostgreSQL `verification_requests`).
 *   Follows Hard Rule 2 (No PII on-chain, encrypted at rest off-chain).
 *
 * Follows naming convention: foldername.filename.extension
 */

import crypto from "crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12; // 96 bits recommended for GCM
const TAG_LENGTH = 16; // 128 bits auth tag

/**
 * Derives a deterministic 32-byte cipher key from environment secret.
 */
function getCipherKey(): Buffer {
  const secret = process.env.ENCRYPTION_KEY || process.env.JWT_SECRET || "rent_a_basa_default_encryption_secret_2026";
  return crypto.createHash("sha256").update(secret).digest();
}

/**
 * Encrypts a plaintext string into a Buffer containing IV + Auth Tag + Ciphertext.
 *
 * @param plaintext - Text to encrypt
 * @returns Combined binary Buffer suitable for PostgreSQL BYTEA column
 */
export function encryptField(plaintext: string): Buffer {
  const key = getCipherKey();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();

  // Format: [IV (12 bytes)][Tag (16 bytes)][Ciphertext (variable)]
  return Buffer.concat([iv, tag, encrypted]);
}

/**
 * Decrypts a binary Buffer produced by `encryptField`.
 *
 * @param buffer - Buffer containing IV + Auth Tag + Ciphertext
 * @returns Original plaintext string
 */
export function decryptField(buffer: Buffer): string {
  if (buffer.length < IV_LENGTH + TAG_LENGTH) {
    throw new Error("Invalid encrypted payload size");
  }

  const key = getCipherKey();
  const iv = buffer.subarray(0, IV_LENGTH);
  const tag = buffer.subarray(IV_LENGTH, IV_LENGTH + TAG_LENGTH);
  const ciphertext = buffer.subarray(IV_LENGTH + TAG_LENGTH);

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(tag);

  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return decrypted.toString("utf8");
}

/**
 * Masks a National ID number showing only the last 4 digits for safe display.
 * E.g., "1994123456789" -> "*********6789"
 */
export function maskNidNumber(nid: string): string {
  if (!nid || nid.length <= 4) {
    return "****";
  }
  const visible = nid.slice(-4);
  const masked = "*".repeat(nid.length - 4);
  return `${masked}${visible}`;
}
