"use client";

import React from "react";
import {
  ShieldCheck,
  Clock,
  AlertTriangle,
  FileText,
  CloudOff,
} from "lucide-react";

export type ChainVerificationStatus =
  | "verified"
  | "pending_confirmation"
  | "mismatch"
  | "not_anchored"
  | "chain_unavailable";

interface ChainVerificationBadgeProps {
  status: ChainVerificationStatus;
  className?: string;
}

const STATUS_CONFIG: Record<
  ChainVerificationStatus,
  {
    label: string;
    tooltip: string;
    classes: string;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  verified: {
    label: "Blockchain Verified",
    tooltip: "Cryptographically verified on Ethereum Sepolia testnet.",
    classes: "bg-emerald-100 text-emerald-800 border-emerald-300",
    Icon: ShieldCheck,
  },
  pending_confirmation: {
    label: "Processing on Sepolia...",
    tooltip: "Transaction broadcasted; awaiting block confirmation.",
    classes: "bg-amber-100 text-amber-800 border-amber-300 animate-pulse",
    Icon: Clock,
  },
  mismatch: {
    label: "CRITICAL: Cryptographic Mismatch",
    tooltip: "CRITICAL: On-chain record does not match off-chain terms.",
    classes: "bg-rose-100 text-rose-800 border-rose-300",
    Icon: AlertTriangle,
  },
  not_anchored: {
    label: "Off-chain Record",
    tooltip: "Off-chain record; not yet submitted to blockchain.",
    classes: "bg-slate-100 text-slate-700 border-slate-300",
    Icon: FileText,
  },
  chain_unavailable: {
    label: "Verification Offline",
    tooltip: "Verification status temporarily offline.",
    classes: "bg-zinc-100 text-zinc-500 border-zinc-200",
    Icon: CloudOff,
  },
};

/**
 * Hard Rule 9: Honest 5-State Blockchain Verification Badge.
 */
export function ChainVerificationBadge({
  status,
  className = "",
}: ChainVerificationBadgeProps) {
  const config = STATUS_CONFIG[status] ?? STATUS_CONFIG.not_anchored;
  const { Icon } = config;

  return (
    <span
      title={config.tooltip}
      className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full border ${config.classes} ${className}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{config.label}</span>
    </span>
  );
}
