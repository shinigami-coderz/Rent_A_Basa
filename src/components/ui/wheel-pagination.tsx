'use client';

import React, { useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Mouse } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface WheelPaginationProps {
  totalPages: number;
  currentPage: number;
  onChange: (page: number) => void;
  visibleCount?: number;
  className?: string;
  showWheelHint?: boolean;
}

/**
 * WheelPagination Component
 * Interactive pagination inspired by ruixen.ui/wheel-pagination (21st.dev).
 * Supports mouse-wheel scrolling, dynamic page scaling, and tactile click navigation.
 */
export function WheelPagination({
  totalPages,
  currentPage,
  onChange,
  visibleCount = 5,
  className,
  showWheelHint = true,
}: WheelPaginationProps) {
  const lastWheelTime = useRef<number>(0);

  // Debounced/throttled mouse-wheel handler
  const handleWheel = useCallback(
    (e: React.WheelEvent<HTMLDivElement>) => {
      // Prevent rapid accidental multi-skips
      const now = Date.now();
      if (now - lastWheelTime.current < 200) return;

      const delta = e.deltaY !== 0 ? e.deltaY : e.deltaX;
      if (Math.abs(delta) < 8) return;

      if (delta > 0) {
        // Scrolled down/right -> Next page
        if (currentPage < totalPages) {
          lastWheelTime.current = now;
          onChange(currentPage + 1);
        }
      } else {
        // Scrolled up/left -> Previous page
        if (currentPage > 1) {
          lastWheelTime.current = now;
          onChange(currentPage - 1);
        }
      }
    },
    [currentPage, totalPages, onChange]
  );

  // Compute visible pages centered around currentPage
  const getVisiblePages = () => {
    if (totalPages <= visibleCount) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }

    const half = Math.floor(visibleCount / 2);
    let start = Math.max(1, currentPage - half);
    const end = Math.min(totalPages, start + visibleCount - 1);

    if (end - start + 1 < visibleCount) {
      start = Math.max(1, end - visibleCount + 1);
    }

    const pages: number[] = [];
    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    return pages;
  };

  const visiblePages = getVisiblePages();

  if (totalPages <= 1) return null;

  return (
    <nav
      aria-label="Pagination Navigation"
      className={cn('flex flex-col items-center gap-2 select-none', className)}
    >
      <div
        onWheel={handleWheel}
        tabIndex={0}
        role="region"
        aria-label="Wheel pagination container. Scroll mouse wheel to change page."
        className="inline-flex items-center gap-1.5 p-1.5 rounded-full bg-white border border-[#e1dbc9] shadow-xs transition-shadow hover:shadow-md focus:outline-none focus:ring-2 focus:ring-[#0e6b57]/20"
      >
        {/* Previous Button */}
        <motion.button
          whileHover={{ scale: currentPage > 1 ? 1.08 : 1 }}
          whileTap={{ scale: currentPage > 1 ? 0.92 : 1 }}
          type="button"
          disabled={currentPage <= 1}
          onClick={() => onChange(currentPage - 1)}
          aria-label="Previous page"
          className={cn(
            'w-9 h-9 rounded-full flex items-center justify-center transition-colors border-0 cursor-pointer',
            currentPage <= 1
              ? 'text-[#52625c]/40 cursor-not-allowed bg-transparent'
              : 'text-[#14231f] hover:bg-[#efeadd] active:bg-[#e8e3d6]'
          )}
        >
          <ChevronLeft className="w-4 h-4" />
        </motion.button>

        {/* First page jump if far from start */}
        {visiblePages[0] > 1 && (
          <>
            <button
              type="button"
              onClick={() => onChange(1)}
              aria-label="Jump to page 1"
              className="w-8 h-8 rounded-full text-xs font-semibold text-[#52625c] hover:bg-[#efeadd] transition-colors border-0 cursor-pointer"
            >
              1
            </button>
            {visiblePages[0] > 2 && (
              <span className="text-[#52625c]/50 text-xs px-0.5">…</span>
            )}
          </>
        )}

        {/* Dynamic Center "Wheel" Track */}
        <div className="flex items-center gap-1 px-1">
          {visiblePages.map((pageNum) => {
            const isActive = pageNum === currentPage;
            const distance = Math.abs(pageNum - currentPage);

            // Dynamic 3D wheel scaling based on distance from center
            const scale = isActive ? 1.08 : distance === 1 ? 0.94 : 0.86;
            const opacity = isActive ? 1 : distance === 1 ? 0.75 : 0.5;

            return (
              <motion.button
                key={pageNum}
                layout
                whileHover={{ scale: isActive ? 1.08 : 1.02 }}
                whileTap={{ scale: 0.94 }}
                type="button"
                onClick={() => onChange(pageNum)}
                aria-current={isActive ? 'page' : undefined}
                aria-label={`Go to page ${pageNum}`}
                style={{ opacity, transform: `scale(${scale})` }}
                className={cn(
                  'relative flex items-center justify-center rounded-full text-sm font-semibold transition-all duration-200 border-0 cursor-pointer',
                  isActive
                    ? 'w-10 h-10 bg-[#0e6b57] text-white shadow-sm'
                    : 'w-9 h-9 text-[#14231f] hover:bg-[#efeadd] bg-transparent'
                )}
              >
                {isActive && (
                  <motion.div
                    layoutId="active-wheel-indicator"
                    className="absolute inset-0 rounded-full bg-[#0e6b57] -z-10"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  />
                )}
                <span>{pageNum}</span>
              </motion.button>
            );
          })}
        </div>

        {/* Last page jump if far from end */}
        {visiblePages[visiblePages.length - 1] < totalPages && (
          <>
            {visiblePages[visiblePages.length - 1] < totalPages - 1 && (
              <span className="text-[#52625c]/50 text-xs px-0.5">…</span>
            )}
            <button
              type="button"
              onClick={() => onChange(totalPages)}
              aria-label={`Jump to page ${totalPages}`}
              className="w-8 h-8 rounded-full text-xs font-semibold text-[#52625c] hover:bg-[#efeadd] transition-colors border-0 cursor-pointer"
            >
              {totalPages}
            </button>
          </>
        )}

        {/* Next Button */}
        <motion.button
          whileHover={{ scale: currentPage < totalPages ? 1.08 : 1 }}
          whileTap={{ scale: currentPage < totalPages ? 0.92 : 1 }}
          type="button"
          disabled={currentPage >= totalPages}
          onClick={() => onChange(currentPage + 1)}
          aria-label="Next page"
          className={cn(
            'w-9 h-9 rounded-full flex items-center justify-center transition-colors border-0 cursor-pointer',
            currentPage >= totalPages
              ? 'text-[#52625c]/40 cursor-not-allowed bg-transparent'
              : 'text-[#14231f] hover:bg-[#efeadd] active:bg-[#e8e3d6]'
          )}
        >
          <ChevronRight className="w-4 h-4" />
        </motion.button>
      </div>

      {/* Wheel Interaction Hint Indicator */}
      {showWheelHint && (
        <div className="flex items-center gap-1.5 text-[11px] text-[#52625c] font-medium tracking-tight mt-1 opacity-80">
          <Mouse className="w-3 h-3 text-[#0e6b57]" />
          <span>Scroll wheel over numbers to cycle pages</span>
          <span className="text-[#52625c]/40">•</span>
          <span>
            Page {currentPage} of {totalPages}
          </span>
        </div>
      )}
    </nav>
  );
}

export default WheelPagination;
