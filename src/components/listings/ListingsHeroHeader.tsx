'use client';

import { motion } from 'framer-motion';
import { Sparkles, Plus } from 'lucide-react';

interface ListingsHeroHeaderProps {
  onOpenCreateListing?: () => void;
}

export function ListingsHeroHeader({
  onOpenCreateListing,
}: ListingsHeroHeaderProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className="mb-8 flex flex-wrap items-end justify-between gap-4"
    >
      <div>
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#e1dbc9] text-[13px] font-semibold text-[#0e6b57] mb-3 shadow-2xs">
          <Sparkles className="w-4 h-4 text-[#0e6b57]" />
          <span>Verified Rentals in Dhaka</span>
        </div>
        <h1 className="font-serif font-semibold text-[36px] sm:text-[46px] md:text-[52px] leading-[1.1] mb-2 tracking-[-0.015em] text-[#14231f]">
          Homes for rent
        </h1>
        <p className="text-[#52625c] text-[16px] sm:text-[17px] max-w-2xl">
          Browse verified apartments and residences across Dhaka with transparent smart contract agreements and deposit security.
        </p>
      </div>

      {onOpenCreateListing && (
        <button
          type="button"
          onClick={onOpenCreateListing}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#0e6b57] hover:bg-[#0b5a49] text-white text-sm font-semibold shadow-xs transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          List a property
        </button>
      )}
    </motion.div>
  );
}

export default ListingsHeroHeader;
