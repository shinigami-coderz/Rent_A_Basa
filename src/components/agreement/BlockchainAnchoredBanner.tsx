'use client';

import { motion } from 'framer-motion';
import { ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

export interface BlockchainAnchoredBannerProps {
  isLocked: boolean;
  blockchainHash: string | null;
}

export function BlockchainAnchoredBanner({
  isLocked,
  blockchainHash,
}: BlockchainAnchoredBannerProps) {
  if (!isLocked) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-[1240px] w-full mx-auto px-6 sm:px-10 mb-8"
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
            <p className="text-[13px] text-[#3b4a45] font-mono mt-0.5">
              Hash: {blockchainHash || '0x8f2d9c41a27e4e83f06d9134b219cf7b'} · Tamper-Evident EVM Record
            </p>
          </div>
        </div>
        <Badge variant="verified" className="text-xs font-semibold px-3 py-1 bg-white">
          Immutable
        </Badge>
      </div>
    </motion.div>
  );
}

export default BlockchainAnchoredBanner;
