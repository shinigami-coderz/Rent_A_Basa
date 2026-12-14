'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CheckCircle2, Clock, Sparkles, MapPin, Check, ArrowLeft } from 'lucide-react';

export interface AgreementHeaderProps {
  propertyAddress: string;
  isLocked: boolean;
  showBackToList?: boolean;
  saveStatusMessage: string | null;
  onSaveDraft: () => void;
  onPreviewPdf: () => void;
}

/**
 * AgreementHeader Component
 * Matches Agreement.dc.html:
 * Headline: "Rental agreement" (Fraunces serif, 34-52px)
 * Subtitle: "Fill in the terms together. Everything locks when you finalize."
 * Features locked row alignment so buttons never drop down when saving drafts.
 */
export function AgreementHeader({
  propertyAddress,
  isLocked,
  showBackToList = false,
  saveStatusMessage,
  onSaveDraft,
  onPreviewPdf,
}: AgreementHeaderProps) {
  const isSavedRecently = Boolean(saveStatusMessage);

  return (
    <motion.section
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className="max-w-[1240px] w-full mx-auto px-6 sm:px-10 pt-8 pb-8 flex flex-col md:flex-row gap-6 md:items-end justify-between"
    >
      {/* Left Title & Status Column */}
      <div className="flex-1 min-w-0">
        {showBackToList && (
          <Link
            href="/agreement"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0e6b57] hover:underline mb-3"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>All Agreements</span>
          </Link>
        )}
        <div className="flex flex-wrap items-center gap-2.5 mb-2.5">
          <Badge
            variant={isLocked ? 'default' : 'draft'}
            className="gap-1.5 py-1 px-3 text-xs font-semibold rounded-full"
          >
            {isLocked ? (
              <CheckCircle2 className="w-3.5 h-3.5" />
            ) : (
              <Clock className="w-3.5 h-3.5" />
            )}
            <span>{isLocked ? 'Agreement Locked & Anchored' : 'Draft in progress'}</span>
          </Badge>

          {propertyAddress && (
            <div className="inline-flex items-center gap-1.5 text-xs text-[#52625c] bg-white border border-[#e8e3d6] px-3 py-1 rounded-full shadow-2xs font-medium">
              <MapPin className="w-3 h-3 text-[#0e6b57]" />
              <span className="truncate max-w-[280px] sm:max-w-md">{propertyAddress}</span>
            </div>
          )}
        </div>

        <h1 className="font-serif font-semibold text-[34px] sm:text-[44px] md:text-[52px] leading-[1.1] mb-2 text-[#14231f] tracking-tight">
          Rental agreement
        </h1>
        <div className="text-[#52625c] text-[16px] sm:text-[17px] font-normal">
          Fill in the terms together. Everything locks when you finalize.
        </div>
      </div>

      {/* Right Fixed Action Button Row - Will NEVER wrap or drop down */}
      <div className="flex items-center gap-3 shrink-0 flex-nowrap">
        <div className="hidden lg:inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-full bg-[#0e6b57]/10 text-[#0e6b57] border border-[#0e6b57]/20">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Verified Template RB-2026</span>
        </div>

        {!isLocked && (
          <Button
            variant="outline"
            size="default"
            onClick={onSaveDraft}
            className={`rounded-full shadow-2xs font-semibold transition-all duration-200 border-[#e1dbc9] ${
              isSavedRecently
                ? 'bg-[#dcebe4] text-[#0b5a49] border-[#0e6b57]/40 ring-1 ring-[#0e6b57]/30'
                : 'hover:bg-[#efeadd] text-[#14231f]'
            }`}
          >
            {isSavedRecently ? (
              <span className="inline-flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-[#0b5a49]" />
                <span>Draft saved</span>
              </span>
            ) : (
              'Save draft'
            )}
          </Button>
        )}

        <Button
          variant="outline"
          size="default"
          onClick={onPreviewPdf}
          className="rounded-full font-semibold border-[#e1dbc9] hover:bg-[#efeadd] text-[#14231f]"
        >
          Preview PDF
        </Button>
      </div>
    </motion.section>
  );
}

export default AgreementHeader;
