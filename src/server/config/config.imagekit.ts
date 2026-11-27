/**
 * Rent_A_Basa - ImageKit Configuration & SDK Initializer
 * File: src/server/config/config.imagekit.ts
 *
 * Description:
 *   Initializes and exports a configured ImageKit instance for server-side
 *   signature generation and media management, complying with Decision D10
 *   (ImageKit direct media upload).
 *
 * Follows naming convention: foldername.filename.extension
 */

import ImageKit from "imagekit";
import { env } from "./config.env";

let imagekitInstance: ImageKit | null = null;

/**
 * Lazily initializes and returns the configured ImageKit instance.
 * Defers construction until request time so Next.js build-time page collection
 * does not fail when ImageKit credentials are omitted in CI/build environments.
 */
export function getImageKit(): ImageKit {
  if (!imagekitInstance) {
    imagekitInstance = new ImageKit({
      publicKey: env.IMAGEKIT_PUBLIC_KEY,
      privateKey: env.IMAGEKIT_PRIVATE_KEY,
      urlEndpoint: env.IMAGEKIT_URL_ENDPOINT,
    });
  }
  return imagekitInstance;
}

/**
 * Interface representing the client-side upload authentication response.
 * Used by the frontend ImageKit SDK to perform direct unsigned uploads.
 */
export interface ImageKitAuthParameters {
  /** Cryptographic HMAC signature verifying server authorization */
  signature: string;
  /** Cryptographically random unique token for this specific upload */
  token: string;
  /** Unix timestamp (in seconds) after which this token expires */
  expire: number;
}
