/**
 * Rent_A_Basa - Unit Tests for Media Upload Services
 * File: src/server/tests/tests.services.upload.test.ts
 *
 * Verifies ImageKit authentication parameter generation and upload validation rules
 * (MIME types, size limits, and security boundaries per category).
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  generateImageKitAuth,
  validateUploadMetadata,
  UPLOAD_CONSTRAINTS,
} from "../services/services.upload";

describe("Direct Media Upload Services (services.upload.ts)", () => {
  it("should generate valid ImageKit authentication parameters", () => {
    const auth = generateImageKitAuth();

    assert.ok(auth.signature, "Signature should be defined");
    assert.ok(auth.token, "Token should be defined");
    assert.ok(typeof auth.expire === "number", "Expire should be a numeric timestamp");
    assert.ok(auth.expire > Math.floor(Date.now() / 1000), "Expire should be in the future");
  });

  it("should successfully validate allowed listing photos within size limits", () => {
    const isValid = validateUploadMetadata(
      "listing_photo",
      "image/jpeg",
      5 * 1024 * 1024 // 5 MB (limit is 10 MB)
    );
    assert.strictEqual(isValid, true);
  });

  it("should reject listing photos exceeding size limit", () => {
    assert.throws(
      () => {
        validateUploadMetadata(
          "listing_photo",
          "image/png",
          15 * 1024 * 1024 // 15 MB (limit is 10 MB)
        );
      },
      /exceeds maximum allowed size/
    );
  });

  it("should reject unauthorized MIME types (e.g. executable or html)", () => {
    assert.throws(
      () => {
        validateUploadMetadata("listing_photo", "application/javascript", 1024);
      },
      /Unsupported file type/
    );
  });

  it("should accept PDFs for payment receipts but reject PDFs for listing photos", () => {
    // Payment receipts permit PDF
    const isValidReceipt = validateUploadMetadata(
      "payment_receipt",
      "application/pdf",
      1 * 1024 * 1024
    );
    assert.strictEqual(isValidReceipt, true);

    // Listing photos forbid PDF
    assert.throws(
      () => {
        validateUploadMetadata("listing_photo", "application/pdf", 1 * 1024 * 1024);
      },
      /Unsupported file type/
    );
  });
});
