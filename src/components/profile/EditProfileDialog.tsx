"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, User, Phone, Mail, Check, Camera } from "lucide-react";
import { UserProfile } from "@/data/mockProfile";
import { authService } from "@/services/authService";
import { uploadService } from "@/services/uploadService";
import { ApiError } from "@/lib/apiClient";

interface EditProfileDialogProps {
  isOpen: boolean;
  profile: UserProfile;
  onClose: () => void;
  onSave: (updated: Partial<UserProfile>) => void;
}

export function EditProfileDialog({
  isOpen,
  profile,
  onClose,
  onSave,
}: EditProfileDialogProps) {
  const [name, setName] = useState(profile.name);
  const [phone, setPhone] = useState(profile.phone);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(
    profile.avatarUrl ?? null
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setName(profile.name);
    setPhone(profile.phone);
    setAvatarPreview(profile.avatarUrl ?? null);
    setAvatarFile(null);
    setError(null);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, profile]);

  if (!isOpen) return null;

  const handlePhotoSelect = (file: File | null) => {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setError("Profile image must be 2 MB or smaller.");
      return;
    }
    setError(null);
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      let nextAvatarUrl = profile.avatarUrl ?? null;
      if (avatarFile) {
        const uploaded = await uploadService.uploadFileDirect(
          avatarFile,
          "/rent_a_basa/avatars"
        );
        nextAvatarUrl = uploaded.url;
      }

      const updatedUser = await authService.updateProfile({
        name: name.trim(),
        phone: phone.trim(),
        ...(avatarFile ? { avatarUrl: nextAvatarUrl } : {}),
      });

      onSave({
        name: updatedUser.name,
        phone: updatedUser.phone,
        avatarUrl: updatedUser.avatar_url ?? nextAvatarUrl,
        initials: updatedUser.name
          .trim()
          .split(" ")
          .map((n) => n[0])
          .join("")
          .toUpperCase()
          .slice(0, 2),
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof ApiError || err instanceof Error
          ? err.message
          : "Failed to save profile changes."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/50 backdrop-blur-xs"
        />

        {/* Modal Window */}
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-profile-dialog-title"
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="relative w-full max-w-md bg-white rounded-[28px] border border-[#e8e3d6] p-6 sm:p-8 shadow-xl z-10 text-left"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b border-[#efeadd] mb-5">
            <h3 id="edit-profile-dialog-title" className="font-serif font-semibold text-xl text-[#14231f]">
              Edit profile
            </h3>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-[#52625c] hover:text-[#14231f] rounded-full hover:bg-[#f6f3ec] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {/* Profile Photo Upload */}
            <div className="flex items-center gap-4 pb-2">
              <div className="w-16 h-16 rounded-full bg-[#c9d9d1] text-[#0b5a49] font-serif text-xl font-semibold flex items-center justify-center overflow-hidden border-2 border-[#e8e3d6] shrink-0">
                {avatarPreview ? (
                  <img
                    src={avatarPreview}
                    alt={name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  profile.initials
                )}
              </div>
              <label className="px-4 py-2 rounded-full border border-[#14231f] text-xs font-semibold text-[#14231f] hover:bg-[#14231f] hover:text-[#f6f3ec] transition-colors cursor-pointer inline-flex items-center gap-1.5">
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) =>
                    handlePhotoSelect(e.target.files?.[0] ?? null)
                  }
                />
                <Camera className="w-3.5 h-3.5" />
                {avatarPreview ? "Change photo" : "Upload photo"}
              </label>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#14231f] uppercase tracking-wider mb-1.5">
                Full name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-[#52625c] absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full text-sm pl-10 pr-4 py-2.5 rounded-xl border border-[#e1dbc9] bg-[#f6f3ec] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0e6b57]/20 text-[#14231f]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#14231f] uppercase tracking-wider mb-1.5">
                Phone number
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-[#52625c] absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full text-sm pl-10 pr-4 py-2.5 rounded-xl border border-[#e1dbc9] bg-[#f6f3ec] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0e6b57]/20 text-[#14231f]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#14231f] uppercase tracking-wider mb-1.5">
                Email address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#52625c] absolute left-3.5 top-3.5" />
                <input
                  type="email"
                  value={profile.email}
                  readOnly
                  disabled
                  className="w-full text-sm pl-10 pr-4 py-2.5 rounded-xl border border-[#e1dbc9] bg-[#efeadd] text-[#52625c] cursor-not-allowed"
                />
              </div>
            </div>

            {error && (
              <div className="rounded-xl bg-[#fbe3da] text-[#9b3a1e] p-3 text-xs">
                {error}
              </div>
            )}

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-3 mt-2 border-t border-[#efeadd]">
              <button
                type="button"
                onClick={onClose}
                disabled={saving}
                className="px-5 py-2.5 rounded-full border border-[#e1dbc9] text-sm font-semibold text-[#52625c] hover:bg-[#f6f3ec] transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <motion.button
                type="submit"
                disabled={saving}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="px-6 py-2.5 rounded-full bg-[#0e6b57] hover:bg-[#0b5a49] text-white text-sm font-semibold transition-all shadow-sm inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <Check className="w-4 h-4" />
                {saving ? "Saving..." : "Save changes"}
              </motion.button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
