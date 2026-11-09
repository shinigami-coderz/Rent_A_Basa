'use client';

import { motion } from 'framer-motion';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CheckCircle2, Clock } from 'lucide-react';

export interface AgreementHeaderProps {
  propertyAddress: string;
  isLocked: boolean;
  saveStatusMessage: string | null;
  onSaveDraft: () => void;
  onPreviewPdf: () => void;
}

export function AgreementHeader({
  propertyAddress,
  isLocked,
  saveStatusMessage,
  onSaveDraft,
  onPreviewPdf,
}: AgreementHeaderProps) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className="max-w-[1240px] w-full mx-auto px-6 sm:px-10 pt-8 pb-10 flex flex-wrap gap-6 items-end justify-between"
    >
      <div>
        <div className="flex items-center gap-2 mb-2">
          <Badge variant={isLocked ? 'default' : 'draft'} className="gap-1 py-1 px-3">
            {isLocked ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
            <span>{isLocked ? 'Agreement Locked' : 'Draft In Progress'}</span>
          </Badge>
          {saveStatusMessage && (
            <span className="text-[13px] text-[#0e6b57] font-medium animate-pulse">
              {saveStatusMessage}
            </span>
          )}
        </div>
        <h1 className="font-serif font-semibold text-[34px] sm:text-[44px] md:text-[50px] leading-[1.1] mb-2 text-[#14231f]">
          Rental agreement
        </h1>
        <div className="text-[#52625c] text-[17px] font-normal">
          {propertyAddress || 'Road 5, Dhanmondi, Dhaka'}
        </div>
      </div>

      <div className="flex flex-wrap gap-3 items-center">
        {!isLocked && (
          <Button
            variant="outline"
            size="default"
            onClick={onSaveDraft}
            className="rounded-full shadow-2xs font-semibold"
          >
            Save draft
          </Button>
        )}
        <Button
          variant="outline"
          size="default"
          onClick={onPreviewPdf}
          className="rounded-full font-semibold"
        >
          Preview PDF
        </Button>
      </div>
    </motion.section>
  );
}

export default AgreementHeader;
