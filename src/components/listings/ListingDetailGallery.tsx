'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, Heart, Camera } from 'lucide-react';

export interface ListingDetailGalleryProps {
  images?: string[];
  title: string;
  isSaved?: boolean;
  onToggleSave?: () => void;
}

/**
 * ListingDetailGallery Component
 * Interactive photo gallery featuring large hero view, slide navigation, and thumbnail strip.
 */
export function ListingDetailGallery({
  images = [],
  title,
  isSaved = false,
  onToggleSave,
}: ListingDetailGalleryProps) {
  const photoList = images.length > 0 ? images : [
    'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1200&q=80',
  ];

  const [currentIndex, setCurrentIndex] = useState(0);

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % photoList.length);
  };

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev - 1 + photoList.length) % photoList.length);
  };

  return (
    <section className="mb-8">
      {/* Hero Showcase Container */}
      <div className="relative w-full h-[320px] sm:h-[420px] md:h-[480px] rounded-[28px] overflow-hidden bg-[#efeadd] border border-[#e8e3d6] shadow-xs">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentIndex}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="absolute inset-0 w-full h-full"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photoList[currentIndex]}
              alt={`${title} - Photo ${currentIndex + 1}`}
              className="w-full h-full object-cover"
            />
          </motion.div>
        </AnimatePresence>

        {/* Soft Gradient Overlay */}
        <div className="absolute inset-0 bg-linear-to-t from-black/40 via-transparent to-black/20 pointer-events-none" />

        {/* Navigation Arrows */}
        {photoList.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous image"
              className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-[#14231f] flex items-center justify-center backdrop-blur-md shadow-md border-0 cursor-pointer transition-transform active:scale-90"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next image"
              className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-[#14231f] flex items-center justify-center backdrop-blur-md shadow-md border-0 cursor-pointer transition-transform active:scale-90"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}

        {/* Top-Right Favorite Heart */}
        {onToggleSave && (
          <button
            type="button"
            onClick={onToggleSave}
            aria-label={isSaved ? 'Remove from saved' : 'Save property'}
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-[#14231f] flex items-center justify-center backdrop-blur-md shadow-md border-0 cursor-pointer transition-transform active:scale-90"
          >
            <Heart
              className={`w-4 h-4 transition-colors ${
                isSaved ? 'fill-[#e05244] text-[#e05244]' : 'text-[#14231f]'
              }`}
            />
          </button>
        )}

        {/* Bottom-Right Photo Counter Badge */}
        <div className="absolute bottom-4 right-4 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/60 backdrop-blur-md text-white text-xs font-medium">
          <Camera className="w-3.5 h-3.5" />
          <span>
            {currentIndex + 1} / {photoList.length} Photos
          </span>
        </div>
      </div>

      {/* Thumbnail Selector Strip */}
      {photoList.length > 1 && (
        <div className="flex items-center gap-3 mt-3 overflow-x-auto pb-1 scrollbar-none">
          {photoList.map((imgUrl, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setCurrentIndex(idx)}
              aria-label={`Select photo ${idx + 1}`}
              className={`relative shrink-0 w-20 h-16 sm:w-24 sm:h-18 rounded-2xl overflow-hidden border-2 transition-all cursor-pointer ${
                idx === currentIndex
                  ? 'border-[#0e6b57] ring-2 ring-[#0e6b57]/20 scale-102'
                  : 'border-transparent opacity-70 hover:opacity-100'
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imgUrl}
                alt={`${title} thumbnail ${idx + 1}`}
                className="w-full h-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

export default ListingDetailGallery;
