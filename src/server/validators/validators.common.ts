/**
 * Rent_A_Basa - Shared Validation Helpers
 * File: src/server/validators/validators.common.ts
 *
 * Description:
 *   Reusable Zod validators enforced across domain request schemas,
 *   including trusted HTTPS media URL verification for ImageKit uploads.
 */

import { z } from "zod";

const TRUSTED_MEDIA_HOSTS = new Set(["ik.imagekit.io"]);

function isTrustedMediaUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:") {
      return false;
    }
    if (parsed.username || parsed.password) {
      return false;
    }
    if (!parsed.pathname || parsed.pathname === "/") {
      return false;
    }

    const hostname = parsed.hostname.toLowerCase();
    if (TRUSTED_MEDIA_HOSTS.has(hostname)) {
      return true;
    }

    const configuredEndpoint = process.env.IMAGEKIT_URL_ENDPOINT?.trim();
    if (configuredEndpoint) {
      try {
        const endpointUrl = new URL(configuredEndpoint);
        if (
          endpointUrl.protocol === "https:" &&
          parsed.origin.toLowerCase() === endpointUrl.origin.toLowerCase()
        ) {
          return true;
        }
      } catch {
        // Ignore malformed optional environment endpoint
      }
    }

    return false;
  } catch {
    return false;
  }
}

/**
 * Validates that a user-supplied evidence/media URL points to an HTTPS
 * trusted storage host (ImageKit) rather than arbitrary external/javascript URIs.
 */
export function trustedMediaUrl(
  message = "URL must be a valid HTTPS ImageKit media link"
) {
  return z
    .string()
    .trim()
    .url(message)
    .max(2048, "Media URL exceeds maximum length")
    .refine(isTrustedMediaUrl, { message });
}

export const uuidSchema = z.string().uuid("Invalid UUID format");

export function isValidUuid(value: string): boolean {
  return uuidSchema.safeParse(value).success;
}
