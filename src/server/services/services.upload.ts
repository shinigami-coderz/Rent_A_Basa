
/**
 * Rent_A_Basa - Direct Media Upload Services
 * File: src/server/services/services.upload.ts
 *
 * Description:
 *   Provides upload security utilities, authentication signature generation for
 *   direct ImageKit uploads, and file metadata validation (MIME types, size limits)
 *   strictly enforcing docs/11-SECURITY-PRIVACY-COMPLIANCE.md §4.
 *
 * Follows naming convention: foldername.filename.extension
 */

import { getImageKit, ImageKitAuthParameters } from "../config/config.imagekit";

/**
 * Permitted file kinds for upload validation
 */
export type UploadCategory =
  | "listing_photo"
  | "condition_log_photo"
  | "payment_receipt"
  | "avatar";

/**
 * Upload constraints per category (Max size in bytes, allowed MIME types)
 */
export const UPLOAD_CONSTRAINTS: Record<
  UploadCategory,
  { maxSizeBytes: number; allowedMimeTypes: string[] }
> = {
  listing_photo: {
    maxSizeBytes: 10 * 1024 * 1024, // 10 MB
    allowedMimeTypes: ["image/jpeg", "image/png", "image/webp"],
  },
  condition_log_photo: {
    maxSizeBytes: 10 * 1024 * 1024, // 10 MB
    allowedMimeTypes: ["image/jpeg", "image/png", "image/webp"],
  },
  payment_receipt: {
    maxSizeBytes: 5 * 1024 * 1024, // 5 MB
    allowedMimeTypes: ["image/jpeg", "image/png", "image/webp", "application/pdf"],
  },
  avatar: {
    maxSizeBytes: 2 * 1024 * 1024, // 2 MB
    allowedMimeTypes: ["image/jpeg", "image/png", "image/webp"],
  },
};

/**
 * Generates an ImageKit authentication signature for client-side direct uploads.
 *
 * @param token - Optional pre-defined token; if omitted, ImageKit generates one.
 * @param expire - Optional expiration timestamp (seconds); defaults to +30 minutes.
 * @returns ImageKitAuthParameters with signature, token, and expire.
 */
export function generateImageKitAuth(
  token?: string,
  expire?: number
): ImageKitAuthParameters {
  const authParams = getImageKit().getAuthenticationParameters(token, expire);
  return {
    signature: authParams.signature,
    token: authParams.token,
    expire: authParams.expire,
  };
}

/**
 * Validates file parameters before upload or database persistence.
 *
 * @param category - Category of the upload (listing_photo, receipt, etc.)
 * @param mimeType - Reported file MIME type
 * @param sizeBytes - File size in bytes
 * @returns boolean true if valid, or throws an Error with details
 */
export function validateUploadMetadata(
  category: UploadCategory,
  mimeType: string,
  sizeBytes: number
): boolean {
  const constraint = UPLOAD_CONSTRAINTS[category];
  if (!constraint) {
    throw new Error(`Invalid upload category: ${category}`);
  }

  if (!constraint.allowedMimeTypes.includes(mimeType.toLowerCase())) {
    throw new Error(
      `Unsupported file type '${mimeType}' for category '${category}'. Allowed: ${constraint.allowedMimeTypes.join(
        ", "
      )}`
    );
  }

  if (sizeBytes > constraint.maxSizeBytes) {
    const maxMb = (constraint.maxSizeBytes / (1024 * 1024)).toFixed(1);
    throw new Error(
      `File size (${(sizeBytes / (1024 * 1024)).toFixed(
        1
      )} MB) exceeds maximum allowed size (${maxMb} MB) for ${category}`
    );
  }

  return true;
}
