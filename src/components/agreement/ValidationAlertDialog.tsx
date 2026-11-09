'use client';

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

export interface ValidationAlertDialogProps {
  isOpen: boolean;
  title?: string;
  message: string;
  onClose: () => void;
}

/**
 * ValidationAlertDialog Component
 * Modern dialog replacing native JS alert() for validation notices.
 */
export function ValidationAlertDialog({
  isOpen,
  title = 'Acknowledgment Required',
  message,
  onClose,
}: ValidationAlertDialogProps) {
  if (!isOpen) return null;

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

        {/* Modal Dialog Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          transition={{ duration: 0.2 }}
          className="relative w-full max-w-md bg-white rounded-[32px] border border-[#e8e3d6] p-6 sm:p-7 shadow-xl z-10"
        >
          <div className="flex items-start justify-between mb-4">
            <div className="w-12 h-12 rounded-full bg-[#f1e4c8] text-[#7a4e00] flex items-center justify-center shrink-0">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full flex items-center justify-center text-[#52625c] hover:bg-[#efeadd] border-0 cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <h3 className="font-serif text-xl font-bold text-[#14231f] mb-2">
            {title}
          </h3>

          <p className="text-sm text-[#52625c] leading-relaxed mb-6">
            {message}
          </p>

          <div className="flex justify-end">
            <Button
              type="button"
              variant="default"
              onClick={onClose}
              className="w-full sm:w-auto rounded-full px-6 py-2.5 text-xs font-semibold bg-[#0e6b57] hover:bg-[#0b5a49]"
            >
              Understood
            </Button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}

export default ValidationAlertDialog;
