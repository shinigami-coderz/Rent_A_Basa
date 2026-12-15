"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ShieldCheck,
  ShieldAlert,
  Clock,
  Phone,
  Mail,
  MapPin,
  Building,
  User,
  Edit3,
  Camera,
  Wallet,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { UserProfile } from "@/data/mockProfile";
import {
  authService,
  type NidVerificationStatus,
} from "@/services/authService";
import { uploadService } from "@/services/uploadService";
import { connectMetaMaskWallet, formatShortAddress } from "@/lib/web3";
import { ApiError } from "@/lib/apiClient";

interface ProfileSidebarProps {
  profile: UserProfile;
  nidStatus?: NidVerificationStatus;
  nidRejectionReason?: string | null;
  onEditProfile: () => void;
  onOpenNidVerification?: () => void;
  onAvatarUpdated?: (avatarUrl: string) => void;
  onWalletUpdated?: (walletAddress: string) => void;
}

export function ProfileSidebar({
  profile,
  nidStatus = "unverified",
  nidRejectionReason,
  onEditProfile,
  onOpenNidVerification,
  onAvatarUpdated,
  onWalletUpdated,
}: ProfileSidebarProps) {
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [connectingWallet, setConnectingWallet] = useState(false);
  const [walletError, setWalletError] = useState<string | null>(null);

  const handleConnectWallet = async () => {
    setWalletError(null);
    setConnectingWallet(true);
    try {
      const { address } = await connectMetaMaskWallet();
      const updatedUser = await authService.updateProfile({
        walletAddress: address,
      });
      onWalletUpdated?.(updatedUser.wallet_address ?? address);
    } catch (err) {
      setWalletError(
        err instanceof ApiError || err instanceof Error
          ? err.message
          : "Failed to connect MetaMask wallet."
      );
    } finally {
      setConnectingWallet(false);
    }
  };

  const handleAvatarChange = async (file: File | null) => {
    if (!file) return;
    setAvatarError(null);
    if (file.size > 2 * 1024 * 1024) {
      setAvatarError("Profile image must be 2 MB or smaller.");
      return;
    }

    setUploadingAvatar(true);
    try {
      const uploaded = await uploadService.uploadFileDirect(
        file,
        "/rent_a_basa/avatars"
      );
      const updatedUser = await authService.updateProfile({
        avatarUrl: uploaded.url,
      });
      onAvatarUpdated?.(updatedUser.avatar_url ?? uploaded.url);
    } catch (err) {
      setAvatarError(
        err instanceof ApiError || err instanceof Error
          ? err.message
          : "Failed to upload profile image."
      );
    } finally {
      setUploadingAvatar(false);
    }
  };
  const roleLabel =
    profile.role === "admin"
      ? "Admin"
      : profile.role === "landlord"
        ? "Landlord"
        : "Tenant";
  const isNidVerified = nidStatus === "verified" || profile.isVerified;
  return (
    <motion.aside
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className="w-full lg:w-[340px] shrink-0 bg-white border border-[#e8e3d6] rounded-[32px] p-8 sm:p-9 shadow-[0_24px_60px_rgba(20,35,31,0.05)] text-left"
    >
      {/* Avatar & Header */}
      <div className="text-center mb-7">
        <div className="relative w-[104px] h-[104px] mx-auto mb-3">
          <div className="w-[104px] h-[104px] rounded-full bg-[#c9d9d1] text-[#0b5a49] font-serif text-[38px] font-semibold flex items-center justify-center border-4 border-white shadow-sm overflow-hidden">
            {profile.avatarUrl ? (
              <img
                src={profile.avatarUrl}
                alt={profile.name}
                className="w-full h-full object-cover"
              />
            ) : (
              profile.initials
            )}
          </div>
          <label
            title="Upload profile photo"
            className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-[#0e6b57] hover:bg-[#0b5a49] text-white flex items-center justify-center border-2 border-white shadow-sm cursor-pointer transition-colors"
          >
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={uploadingAvatar}
              className="hidden"
              onChange={(e) =>
                handleAvatarChange(e.target.files?.[0] ?? null)
              }
            />
            {uploadingAvatar ? (
              <span className="inline-block w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <Camera className="w-3.5 h-3.5" />
            )}
          </label>
        </div>
        <label className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0e6b57] hover:underline cursor-pointer mb-2">
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={uploadingAvatar}
            className="hidden"
            onChange={(e) =>
              handleAvatarChange(e.target.files?.[0] ?? null)
            }
          />
          {uploadingAvatar
            ? "Uploading photo..."
            : profile.avatarUrl
              ? "Change photo"
              : "Upload photo"}
        </label>
        {avatarError && (
          <p className="text-[11px] text-[#9b3a1e] mb-2">{avatarError}</p>
        )}
        <h2 className="font-serif font-semibold text-2xl text-[#14231f] mb-1">
          {profile.name}
        </h2>
        <div className="flex items-center gap-2 justify-center flex-wrap mt-2.5">
          <Badge
            variant="verified"
            className="text-xs font-semibold bg-[#dcebe4] text-[#0b5a49] border-none px-3 py-1 capitalize"
          >
            {roleLabel}
          </Badge>
          {isNidVerified ? (
            <Badge
              variant="verified"
              className="text-xs font-semibold bg-[#d1fae5] text-[#065f46] border-none px-3 py-1 gap-1"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              NID Verified
            </Badge>
          ) : nidStatus === "pending" ? (
            <Badge
              variant="amber"
              className="text-xs font-semibold bg-[#f1e4c8] text-[#7a4e00] border-none px-3 py-1 gap-1"
            >
              <Clock className="w-3.5 h-3.5" />
              Pending (3 days)
            </Badge>
          ) : (
            <Badge
              variant="amber"
              className="text-xs font-semibold bg-[#fbe3da] text-[#9b3a1e] border-none px-3 py-1 gap-1"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              {nidStatus === "rejected" ? "NID Rejected" : "NID Unverified"}
            </Badge>
          )}
        </div>
      </div>

      {/* Info Rows */}
      <div className="flex flex-col text-left">
        {/* Phone */}
        <div className="py-3.5 border-t border-[#efeadd]">
          <div className="text-[11px] font-semibold tracking-wider uppercase text-[#52625c] mb-1 flex items-center gap-1.5">
            <Phone className="w-3.5 h-3.5 text-[#0e6b57]" />
            Phone
          </div>
          <div className="text-[15px] text-[#14231f] font-medium font-mono">
            {profile.phone}
          </div>
        </div>

        {/* Email */}
        <div className="py-3.5 border-t border-[#efeadd]">
          <div className="text-[11px] font-semibold tracking-wider uppercase text-[#52625c] mb-1 flex items-center gap-1.5">
            <Mail className="w-3.5 h-3.5 text-[#0e6b57]" />
            Email
          </div>
          <div className="text-[15px] text-[#14231f] font-medium">
            {profile.email}
          </div>
        </div>

        {/* Current address */}
        <div className="py-3.5 border-t border-[#efeadd]">
          <div className="text-[11px] font-semibold tracking-wider uppercase text-[#52625c] mb-1 flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-[#0e6b57]" />
            Current address
          </div>
          <div className="text-sm text-[#14231f] leading-relaxed">
            {profile.currentAddress}
          </div>
        </div>

        {/* Landlord */}
        <div className="py-3.5 border-t border-[#efeadd]">
          <div className="text-[11px] font-semibold tracking-wider uppercase text-[#52625c] mb-1 flex items-center gap-1.5">
            <User className="w-3.5 h-3.5 text-[#0e6b57]" />
            Landlord
          </div>
          <div className="text-[15px] text-[#14231f] font-medium">
            {profile.landlordName}
          </div>
        </div>

        {/* Community */}
        <div className="py-3.5 border-t border-[#efeadd]">
          <div className="text-[11px] font-semibold tracking-wider uppercase text-[#52625c] mb-1 flex items-center gap-1.5">
            <Building className="w-3.5 h-3.5 text-[#0e6b57]" />
            Community
          </div>
          <div className="text-[15px] text-[#14231f] font-medium">
            {profile.communityName}
          </div>
        </div>

        {/* Signing Wallet (Profile Default or MetaMask) */}
        <div className="py-3.5 border-t border-[#efeadd]">
          <div className="text-[11px] font-semibold tracking-wider uppercase text-[#52625c] mb-1.5 flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5">
              <Wallet className="w-3.5 h-3.5 text-[#0e6b57]" />
              {profile.walletSource === "metamask"
                ? "MetaMask (Sepolia)"
                : "Profile Wallet"}
            </span>
            {profile.walletAddress && (
              <span className="text-[10px] font-mono text-[#0e6b57] bg-[#dcebe4] px-2 py-0.5 rounded-full">
                {formatShortAddress(profile.walletAddress)}
              </span>
            )}
          </div>

          {profile.walletSource === "metamask" &&
            profile.defaultWalletAddress &&
            profile.defaultWalletAddress.toLowerCase() !==
              profile.walletAddress?.toLowerCase() && (
              <div className="text-[11px] text-[#52625c] mb-2">
                Linked to default:{" "}
                <span className="font-mono text-[#14231f]">
                  {formatShortAddress(profile.defaultWalletAddress)}
                </span>
              </div>
            )}

          {profile.walletLinks && profile.walletLinks.length > 0 && (
            <div className="text-[10px] text-[#52625c] bg-[#f6f3ec] rounded-xl px-2.5 py-1.5 mb-2">
              Last switch:{" "}
              <span className="font-mono">
                {formatShortAddress(profile.walletLinks[0].previous_address)}
              </span>{" "}
              →{" "}
              <span className="font-mono text-[#0e6b57]">
                {formatShortAddress(profile.walletLinks[0].new_address)}
              </span>
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              disabled={connectingWallet}
              onClick={handleConnectWallet}
              className="w-full py-2 px-3.5 rounded-full border border-[#0e6b57] text-[#0e6b57] hover:bg-[#dcebe4]/60 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60 inline-flex items-center justify-center gap-1.5"
            >
              <Wallet className="w-3.5 h-3.5" />
              {connectingWallet
                ? "Connecting MetaMask..."
                : profile.walletSource === "metamask"
                  ? "Switch MetaMask Account"
                  : "Switch to MetaMask"}
            </button>

            {profile.walletSource === "metamask" &&
              profile.defaultWalletAddress && (
                <button
                  type="button"
                  disabled={connectingWallet}
                  onClick={async () => {
                    setWalletError(null);
                    setConnectingWallet(true);
                    try {
                      const updated = await authService.updateProfile({
                        useDefaultWallet: true,
                      });
                      if (updated.wallet_address) {
                        onWalletUpdated?.(updated.wallet_address);
                      }
                    } catch (err) {
                      setWalletError(
                        err instanceof ApiError || err instanceof Error
                          ? err.message
                          : "Failed to restore default profile wallet."
                      );
                    } finally {
                      setConnectingWallet(false);
                    }
                  }}
                  className="w-full py-1.5 px-3 rounded-full text-[11px] font-medium text-[#52625c] hover:text-[#14231f] hover:bg-[#f6f3ec] transition-colors cursor-pointer"
                >
                  Use Default Profile Wallet
                </button>
              )}
          </div>
          {walletError && (
            <p className="text-[11px] text-[#9b3a1e] mt-1.5">{walletError}</p>
          )}
        </div>
      </div>

      {/* NID Verification Card & Actions */}
      <div className="pt-5 border-t border-[#efeadd] flex flex-col gap-3">
        {!isNidVerified && (
          <div className="rounded-2xl bg-[#f6f3ec] border border-[#e8e3d6] p-3.5 text-xs">
            {nidStatus === "pending" ? (
              <div className="flex items-start gap-2 text-[#7a4e00]">
                <Clock className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Your NID is under admin review and will be verified within{" "}
                  <strong>3 days</strong>.
                </span>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                <div className="flex items-start gap-2 text-[#9b3a1e]">
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    {nidStatus === "rejected"
                      ? nidRejectionReason ||
                        "Your previous NID submission was rejected. Please upload clear photos again."
                      : "Verify your NID (front & back photos) to add properties or enter rental agreements."}
                  </span>
                </div>
                {onOpenNidVerification && (
                  <button
                    type="button"
                    onClick={onOpenNidVerification}
                    className="w-full py-2.5 px-4 rounded-full bg-[#0e6b57] hover:bg-[#0b5a49] text-white font-semibold text-xs transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    {nidStatus === "rejected" ? "Resubmit NID" : "Verify NID"}
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {profile.role === "admin" && (
          <Link
            href="/admin/verifications"
            className="w-full text-center bg-[#0e6b57] hover:bg-[#0b5a49] text-white rounded-full py-3 px-4 font-semibold text-sm transition-all inline-flex items-center justify-center gap-2"
          >
            <ShieldCheck className="w-4 h-4" />
            Admin NID Review Queue
          </Link>
        )}

        <motion.button
          type="button"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={onEditProfile}
          className="w-full text-center border-[1.5px] border-[#14231f] hover:bg-[#14231f] hover:text-[#f6f3ec] text-[#14231f] rounded-full py-3 px-4 font-semibold text-sm sm:text-[15px] transition-all cursor-pointer inline-flex items-center justify-center gap-2"
        >
          <Edit3 className="w-4 h-4" />
          Edit profile
        </motion.button>
      </div>
    </motion.aside>
  );
}
