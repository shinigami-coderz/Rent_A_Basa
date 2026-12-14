'use client';

import { motion } from 'framer-motion';
import { ShieldCheck, ExternalLink } from 'lucide-react';
import {
  ChainVerificationBadge,
  type ChainVerificationStatus,
} from '@/components/ui/ChainVerificationBadge';

export interface BlockchainAnchoredBannerProps {
  isLocked: boolean;
  blockchainHash: string | null;
  chainStatus?: ChainVerificationStatus;
}

export function BlockchainAnchoredBanner({
  isLocked,
  blockchainHash,
  chainStatus = 'not_anchored',
}: BlockchainAnchoredBannerProps) {
  if (!isLocked) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-310 w-full mx-auto px-6 sm:px-10 mb-8"
    >
      <div className="bg-[#dcebe4] border border-[#0e6b57]/40 rounded-3xl p-6 flex flex-wrap items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-full bg-[#0e6b57] text-white flex items-center justify-center shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h4 className="font-semibold text-[16px] text-[#0b5a49]">
              Agreement Finalized & Anchored
            </h4>
            <p className="text-[13px] text-[#3b4a45] font-mono mt-0.5 flex flex-wrap items-center gap-2">
              <span>Hash: {blockchainHash || 'Pending on-chain anchor'} · Sepolia Testnet</span>
              {blockchainHash && /^0x[a-fA-F0-9]{64}$/.test(blockchainHash) && (
                <a
                  href={`https://sepolia.etherscan.io/tx/${blockchainHash}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[#0e6b57] font-sans font-semibold hover:underline"
                >
                  View on Sepolia Etherscan <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </p>
          </div>
        </div>
        <ChainVerificationBadge status={chainStatus} />
      </div>
    </motion.div>
  );
}

export default BlockchainAnchoredBanner;
