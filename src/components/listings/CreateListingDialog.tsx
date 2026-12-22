"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { X, Upload, CheckCircle2, ShieldAlert, Clock } from "lucide-react";
import { listingService } from "@/services/listingService";
import { uploadService } from "@/services/uploadService";
import type { NidVerificationStatus } from "@/services/authService";
import type { Listing } from "@/types";

interface CreateListingDialogProps {
  isOpen: boolean;
  nidVerified?: boolean;
  nidStatus?: NidVerificationStatus;
  onClose: () => void;
  onCreated: (listing: Listing) => void;
}

export function CreateListingDialog({
  isOpen,
  nidVerified = false,
  nidStatus = "unverified",
  onClose,
  onCreated,
}: CreateListingDialogProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [propertyType, setPropertyType] = useState<
    "flat" | "room" | "sublet" | "duplex"
  >("flat");
  const [area, setArea] = useState("Dhanmondi");
  const [address, setAddress] = useState("");
  const [monthlyRent, setMonthlyRent] = useState("25000");
  const [deposit, setDeposit] = useState("50000");
  const [bedrooms, setBedrooms] = useState("2");
  const [bathrooms, setBathrooms] = useState("2");
  const [availableFrom, setAvailableFrom] = useState("2026-12-01");
  const [photoFiles, setPhotoFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const photoPreviews = useMemo(
    () =>
      photoFiles.map((file) => ({
        file,
        previewUrl: URL.createObjectURL(file),
      })),
    [photoFiles]
  );

  useEffect(() => {
    return () => {
      for (const item of photoPreviews) {
        URL.revokeObjectURL(item.previewUrl);
      }
    };
  }, [photoPreviews]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  if (!nidVerified) {
    return (
      <AnimatePresence>
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#14231f]/50 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            className="bg-white border border-[#e8e3d6] rounded-[28px] max-w-md w-full p-6 sm:p-8 shadow-2xl text-center"
          >
            <div className="w-12 h-12 rounded-full bg-[#fbe3da] text-[#9b3a1e] flex items-center justify-center mx-auto mb-4">
              {nidStatus === "pending" ? (
                <Clock className="w-6 h-6 text-[#7a4e00]" />
              ) : (
                <ShieldAlert className="w-6 h-6" />
              )}
            </div>
            <h3 className="font-serif text-2xl font-semibold text-[#14231f] mb-2">
              {nidStatus === "pending"
                ? "NID Verification Pending"
                : "NID Verification Required"}
            </h3>
            <p className="text-sm text-[#52625c] mb-6 leading-relaxed">
              {nidStatus === "pending"
                ? "Your National ID submission is currently under admin review and will be verified within 3 days. You can add properties once verified."
                : "Landlords must complete National ID (NID) verification before adding a property listing."}
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-full border border-[#d8d1be] text-xs font-semibold text-[#14231f] hover:bg-[#f6f3ec] cursor-pointer"
              >
                Close
              </button>
              <Link
                href="/profile"
                onClick={onClose}
                className="px-6 py-2.5 rounded-full bg-[#0e6b57] hover:bg-[#0b5a49] text-white text-xs font-semibold"
              >
                Go to Profile
              </Link>
            </div>
          </motion.div>
        </div>
      </AnimatePresence>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const photos = await Promise.all(
        photoFiles.map(async (file, idx) => {
          const uploaded = await uploadService.uploadFileDirect(
            file,
            "/rent_a_basa/listings"
          );
          return {
            imagekitFileId: uploaded.fileId,
            url: uploaded.url,
            thumbnailUrl: uploaded.thumbnailUrl,
            sortOrder: idx,
          };
        })
      );

      const created = await listingService.createListing({
        title: title.trim(),
        description: description.trim(),
        propertyType,
        area: area.trim(),
        address: address.trim(),
        monthlyRentBdt: Number(monthlyRent),
        depositBdt: Number(deposit),
        bedrooms: Number(bedrooms),
        bathrooms: Number(bathrooms),
        amenities: ["lift", "generator", "cctv"],
        availableFrom,
        photos,
      });

      setPhotoFiles([]);
      onCreated(created);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to publish listing."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/50 backdrop-blur-xs"
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="relative w-full max-w-xl bg-white rounded-[28px] border border-[#e8e3d6] p-6 sm:p-8 shadow-xl z-10 text-left max-h-[90vh] overflow-y-auto"
        >
          <div className="flex items-start justify-between pb-4 border-b border-[#efeadd] mb-5">
            <div>
              <h3 className="font-serif font-semibold text-xl text-[#14231f]">
                List a property
              </h3>
              <p className="text-xs text-[#52625c] mt-0.5">
                Requires authenticated landlord account. Photos upload directly to ImageKit.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-[#52625c] hover:text-[#14231f] rounded-full hover:bg-[#f6f3ec] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#14231f] mb-1">
                Listing Title
              </label>
              <input
                type="text"
                required
                minLength={5}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Sunlit 3-Bed Flat in Dhanmondi"
                className="w-full text-sm px-4 py-2.5 rounded-xl border border-[#e1dbc9] bg-[#f6f3ec] focus:bg-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#14231f] mb-1">
                  Property Type
                </label>
                <select
                  value={propertyType}
                  onChange={(e) =>
                    setPropertyType(
                      e.target.value as "flat" | "room" | "sublet" | "duplex"
                    )
                  }
                  className="w-full text-sm px-4 py-2.5 rounded-xl border border-[#e1dbc9] bg-[#f6f3ec]"
                >
                  <option value="flat">Flat</option>
                  <option value="room">Room</option>
                  <option value="sublet">Sublet</option>
                  <option value="duplex">Duplex</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#14231f] mb-1">
                  Area
                </label>
                <input
                  type="text"
                  required
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  className="w-full text-sm px-4 py-2.5 rounded-xl border border-[#e1dbc9] bg-[#f6f3ec]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#14231f] mb-1">
                Full Address
              </label>
              <input
                type="text"
                required
                minLength={5}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="House 12, Road 5, Dhanmondi, Dhaka"
                className="w-full text-sm px-4 py-2.5 rounded-xl border border-[#e1dbc9] bg-[#f6f3ec]"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#14231f] mb-1">
                  Rent (BDT)
                </label>
                <input
                  type="number"
                  required
                  min={1000}
                  value={monthlyRent}
                  onChange={(e) => setMonthlyRent(e.target.value)}
                  className="w-full text-sm px-3 py-2 rounded-xl border border-[#e1dbc9] bg-[#f6f3ec]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#14231f] mb-1">
                  Deposit
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  value={deposit}
                  onChange={(e) => setDeposit(e.target.value)}
                  className="w-full text-sm px-3 py-2 rounded-xl border border-[#e1dbc9] bg-[#f6f3ec]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#14231f] mb-1">
                  Beds
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  value={bedrooms}
                  onChange={(e) => setBedrooms(e.target.value)}
                  className="w-full text-sm px-3 py-2 rounded-xl border border-[#e1dbc9] bg-[#f6f3ec]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#14231f] mb-1">
                  Baths
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  value={bathrooms}
                  onChange={(e) => setBathrooms(e.target.value)}
                  className="w-full text-sm px-3 py-2 rounded-xl border border-[#e1dbc9] bg-[#f6f3ec]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#14231f] mb-1">
                  Available From
                </label>
                <input
                  type="date"
                  required
                  value={availableFrom}
                  onChange={(e) => setAvailableFrom(e.target.value)}
                  className="w-full text-sm px-4 py-2 rounded-xl border border-[#e1dbc9] bg-[#f6f3ec]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#14231f] mb-1">
                  Property Photos (Multiple · ImageKit)
                </label>
                <label className="flex items-center gap-2 px-4 py-2 rounded-xl border border-dashed border-[#0e6b57] bg-[#f6f3ec] text-xs font-medium text-[#0e6b57] cursor-pointer hover:bg-[#dcebe4]/40 transition-colors">
                  <Upload className="w-4 h-4 shrink-0" />
                  <span className="truncate">
                    {photoFiles.length > 0
                      ? `${photoFiles.length} photo${photoFiles.length > 1 ? "s" : ""} selected (add more...)`
                      : "Choose multiple images..."}
                  </span>
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const picked = Array.from(e.target.files || []);
                      if (picked.length > 0) {
                        setPhotoFiles((prev) => [...prev, ...picked].slice(0, 10));
                      }
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>
            </div>

            {photoPreviews.length > 0 && (
              <div className="grid grid-cols-4 sm:grid-cols-5 gap-2.5">
                {photoPreviews.map((item, idx) => (
                  <div
                    key={`${item.file.name}-${idx}`}
                    className="relative group aspect-square rounded-xl overflow-hidden border border-[#e1dbc9] bg-[#f6f3ec]"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.previewUrl}
                      alt={item.file.name}
                      className="w-full h-full object-cover"
                    />
                    {idx === 0 && (
                      <span className="absolute bottom-1 left-1 text-[9px] font-semibold bg-[#0e6b57] text-white px-1.5 py-0.5 rounded-full">
                        Cover
                      </span>
                    )}
                    <button
                      type="button"
                      aria-label={`Remove ${item.file.name}`}
                      onClick={() =>
                        setPhotoFiles((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/65 text-white flex items-center justify-center hover:bg-[#9b3a1e] cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#14231f] mb-1">
                Description (min 20 chars)
              </label>
              <textarea
                required
                minLength={20}
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe natural light, floor, security, gas, and nearby amenities..."
                className="w-full text-sm px-4 py-2.5 rounded-xl border border-[#e1dbc9] bg-[#f6f3ec]"
              />
            </div>

            {error && (
              <div className="text-xs text-[#9b3a1e] bg-[#fbe3da] p-3 rounded-xl">
                {error}
              </div>
            )}

            <div className="flex justify-end gap-3 pt-3 border-t border-[#efeadd]">
              <button
                type="button"
                disabled={submitting}
                onClick={onClose}
                className="px-5 py-2.5 rounded-full text-sm font-semibold text-[#52625c] hover:bg-[#f6f3ec] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#0e6b57] hover:bg-[#0b5a49] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
              >
                <CheckCircle2 className="w-4 h-4" />
                {submitting ? "Publishing..." : "Publish listing"}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
