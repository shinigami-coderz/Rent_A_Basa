"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Upload,
  ShieldCheck,
  Clock,
  AlertCircle,
  CheckCircle2,
  CreditCard,
} from "lucide-react";
import { uploadService } from "@/services/uploadService";
import { authService } from "@/services/authService";
import { ApiError } from "@/lib/apiClient";

interface NidVerificationDialogProps {
  isOpen: boolean;
  defaultFullName: string;
  onClose: () => void;
  onSubmitted: () => void;
}

export function NidVerificationDialog({
  isOpen,
  defaultFullName,
  onClose,
  onSubmitted,
}: NidVerificationDialogProps) {
  const [fullName, setFullName] = useState(defaultFullName);
  const [nidNumber, setNidNumber] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [frontFile, setFrontFile] = useState<File | null>(null);
  const [backFile, setBackFile] = useState<File | null>(null);
  const [frontPreview, setFrontPreview] = useState<string | null>(null);
  const [backPreview, setBackPreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleFileChange = (
    side: "front" | "back",
    file: File | null
  ) => {
    if (!file) return;
    const previewUrl = URL.createObjectURL(file);
    if (side === "front") {
      setFrontFile(file);
      setFrontPreview(previewUrl);
    } else {
      setBackFile(file);
      setBackPreview(previewUrl);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanedNid = nidNumber.replace(/\s+/g, "");
    if (!/^\d{10,17}$/.test(cleanedNid)) {
      setError("NID number must be 10 to 17 digits.");
      return;
    }

    if (!fullName.trim() || fullName.trim().length < 2) {
      setError("Full legal name as on NID is required.");
      return;
    }

    if (!dateOfBirth) {
      setError("Date of birth is required.");
      return;
    }

    if (!frontFile || !backFile) {
      setError("Please upload both Front and Back images of your NID card.");
      return;
    }

    setSubmitting(true);
    try {
      const [frontUploaded, backUploaded] = await Promise.all([
        uploadService.uploadFileDirect(frontFile, "/rent_a_basa/nid"),
        uploadService.uploadFileDirect(backFile, "/rent_a_basa/nid"),
      ]);

      await authService.submitNidVerification({
        nidNumber: cleanedNid,
        fullName: fullName.trim(),
        dateOfBirth,
        nidFrontPhotoUrl: frontUploaded.url,
        nidBackPhotoUrl: backUploaded.url,
      });

      onSubmitted();
      onClose();
    } catch (err) {
      setError(
        err instanceof ApiError || err instanceof Error
          ? err.message
          : "Failed to submit NID verification. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#14231f]/50 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
          className="bg-white border border-[#e8e3d6] rounded-[28px] max-w-lg w-full p-6 sm:p-8 shadow-2xl max-h-[90vh] overflow-y-auto text-left"
        >
          <div className="flex items-start justify-between gap-4 mb-5">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#0e6b57] mb-1">
                <ShieldCheck className="w-4 h-4" />
                Identity Verification
              </div>
              <h3 className="font-serif text-2xl font-semibold text-[#14231f]">
                Verify Your National ID (NID)
              </h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-full hover:bg-[#f6f3ec] text-[#52625c] cursor-pointer"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="rounded-2xl bg-[#f1e4c8]/55 border border-[#e5d2a7] px-4 py-3 mb-5 flex items-start gap-2.5 text-xs text-[#6a4400]">
            <Clock className="w-4 h-4 shrink-0 mt-0.5 text-[#7a4e00]" />
            <span>
              Upload clear photos of <strong>both sides</strong> of your NID card. An admin will review and verify your account within{" "}
              <strong>3 days</strong>. Verified NID is required to add properties or enter rental agreements.
            </span>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#14231f] uppercase tracking-wider mb-1.5">
                Full Name (as on NID)
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Rafiq Hasan"
                className="w-full text-sm px-4 py-2.5 rounded-xl border border-[#e1dbc9] bg-[#f6f3ec] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0e6b57]/20"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#14231f] uppercase tracking-wider mb-1.5">
                  NID Number (10–17 digits)
                </label>
                <div className="relative">
                  <CreditCard className="w-4 h-4 text-[#52625c] absolute left-3.5 top-3" />
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    value={nidNumber}
                    onChange={(e) => setNidNumber(e.target.value)}
                    placeholder="e.g. 1995123456789"
                    className="w-full text-sm pl-10 pr-4 py-2.5 rounded-xl border border-[#e1dbc9] bg-[#f6f3ec] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0e6b57]/20 font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#14231f] uppercase tracking-wider mb-1.5">
                  Date of Birth
                </label>
                <input
                  type="date"
                  required
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                  className="w-full text-sm px-4 py-2.5 rounded-xl border border-[#e1dbc9] bg-[#f6f3ec] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0e6b57]/20"
                />
              </div>
            </div>

            {/* Two-sided NID Image Uploads */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="border-2 border-dashed border-[#d8d1be] hover:border-[#0e6b57] rounded-2xl p-4 bg-[#f6f3ec]/60 flex flex-col items-center justify-center text-center cursor-pointer transition-colors min-h-[140px]">
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) =>
                    handleFileChange("front", e.target.files?.[0] ?? null)
                  }
                />
                {frontPreview ? (
                  <div className="w-full flex flex-col items-center gap-2">
                    <img
                      src={frontPreview}
                      alt="NID Front Preview"
                      className="w-full h-24 object-cover rounded-xl border border-[#e8e3d6]"
                    />
                    <span className="text-[11px] font-semibold text-[#0e6b57] flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Front side selected
                    </span>
                  </div>
                ) : (
                  <>
                    <Upload className="w-6 h-6 text-[#0e6b57] mb-2" />
                    <span className="text-xs font-semibold text-[#14231f]">
                      NID Front Side
                    </span>
                    <span className="text-[11px] text-[#52625c] mt-0.5">
                      Click to upload photo
                    </span>
                  </>
                )}
              </label>

              <label className="border-2 border-dashed border-[#d8d1be] hover:border-[#0e6b57] rounded-2xl p-4 bg-[#f6f3ec]/60 flex flex-col items-center justify-center text-center cursor-pointer transition-colors min-h-[140px]">
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) =>
                    handleFileChange("back", e.target.files?.[0] ?? null)
                  }
                />
                {backPreview ? (
                  <div className="w-full flex flex-col items-center gap-2">
                    <img
                      src={backPreview}
                      alt="NID Back Preview"
                      className="w-full h-24 object-cover rounded-xl border border-[#e8e3d6]"
                    />
                    <span className="text-[11px] font-semibold text-[#0e6b57] flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Back side selected
                    </span>
                  </div>
                ) : (
                  <>
                    <Upload className="w-6 h-6 text-[#0e6b57] mb-2" />
                    <span className="text-xs font-semibold text-[#14231f]">
                      NID Back Side
                    </span>
                    <span className="text-[11px] text-[#52625c] mt-0.5">
                      Click to upload photo
                    </span>
                  </>
                )}
              </label>
            </div>

            {error && (
              <div className="rounded-xl bg-[#fbe3da] text-[#9b3a1e] p-3 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="px-5 py-2.5 rounded-full border border-[#d8d1be] text-xs font-semibold text-[#14231f] hover:bg-[#f6f3ec] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-2.5 rounded-full bg-[#0e6b57] hover:bg-[#0b5a49] text-white text-xs font-semibold transition-all cursor-pointer disabled:opacity-60 inline-flex items-center gap-2"
              >
                {submitting ? (
                  <>
                    <span className="inline-block w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Uploading & Submitting...
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    Verify NID
                  </>
                )}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
