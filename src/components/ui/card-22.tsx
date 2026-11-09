'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  Star,
  Bed,
  Bath,
  Maximize2,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';

export interface PlaceCardProps {
  id: string;
  images: string[];
  tags: string[];
  rating?: number;
  title: string;
  location: string;
  beds: number;
  baths: number;
  sqft: number;
  pricePerMonth: number;
  isVerified?: boolean;
  isSaved?: boolean;
  isPriority?: boolean;
  onToggleSave?: (id: string) => void;
}

/**
 * PlaceCard Component (card-22 from 21st.dev)
 * Interactive card with multi-image carousel, verified badge, specs strip, and direct link to Agreement.
 */
export function PlaceCard({
  id,
  images,
  tags,
  rating = 4.9,
  title,
  location,
  beds,
  baths,
  sqft,
  pricePerMonth,
  isVerified = true,
  isSaved = false,
  isPriority = false,
  onToggleSave,
}: PlaceCardProps) {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  // Priority cards start marked as loaded to display immediately from cache on reload
  const [imageLoaded, setImageLoaded] = useState(isPriority);
  const imgRef = useRef<HTMLImageElement | null>(null);

  // Check if image is already cached by browser on reload or carousel switch
  useEffect(() => {
    if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
      setImageLoaded(true);
    }
  }, [currentImageIndex]);

  const prevImage = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setImageLoaded(false);
    setCurrentImageIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };

  const nextImage = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setImageLoaded(false);
    setCurrentImageIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="group bg-white rounded-[28px] border border-[#e8e3d6] p-3 shadow-[0_10px_30px_rgba(20,35,31,0.04)] hover:shadow-[0_20px_45px_rgba(20,35,31,0.09)] transition-all flex flex-col justify-between h-full"
    >
      {/* Image Carousel Header */}
      <div className="relative h-[240px] rounded-[22px] overflow-hidden bg-[#efeadd]">
        {/* Placeholder shimmer while image is loading */}
        {!imageLoaded && (
          <div className="absolute inset-0 animate-shimmer" />
        )}

        {/* Images with Slide Animation */}
        <AnimatePresence initial={false} mode="wait">
          <motion.div
            key={currentImageIndex}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="absolute inset-0 w-full h-full"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={(node) => {
                imgRef.current = node;
                // If browser has already cached image on reload, reveal immediately
                if (node && node.complete && node.naturalWidth > 0 && !imageLoaded) {
                  setImageLoaded(true);
                }
              }}
              src={images[currentImageIndex] || images[0]}
              alt={`${title} photo ${currentImageIndex + 1}`}
              onLoad={() => setImageLoaded(true)}
              loading={isPriority ? 'eager' : 'lazy'}
              decoding={isPriority ? 'sync' : 'async'}
              // @ts-expect-error fetchpriority is standard in modern browsers
              fetchpriority={isPriority ? 'high' : 'auto'}
              className={`w-full h-full object-cover transition-all duration-300 group-hover:scale-105 ${
                imageLoaded ? 'opacity-100 scale-100' : 'opacity-0 scale-105'
              }`}
            />
          </motion.div>
        </AnimatePresence>

        {/* Soft Vignette Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-black/25 pointer-events-none" />

        {/* Top-Left: Verified Badge */}
        {isVerified && (
          <Badge
            variant="verified"
            className="absolute left-3.5 top-3.5 backdrop-blur-md bg-white/95 text-[#0b5a49] gap-1 px-3 py-1 shadow-sm font-semibold text-xs z-10"
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-[#0e6b57]" />
            Verified
          </Badge>
        )}

        {/* Top-Right: Favorite Heart Button */}
        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          type="button"
          aria-label={isSaved ? 'Remove from saved' : 'Save listing'}
          onClick={(e) => {
            e.preventDefault();
            onToggleSave?.(id);
          }}
          className="absolute right-3.5 top-3.5 w-10 h-10 rounded-full bg-white/90 backdrop-blur-md border-0 flex items-center justify-center cursor-pointer shadow-sm text-[#14231f] hover:bg-white transition-colors z-10"
        >
          <Heart
            className={`w-4 h-4 transition-colors ${
              isSaved ? 'fill-[#d9534f] text-[#d9534f]' : 'text-[#14231f]'
            }`}
          />
        </motion.button>

        {/* Carousel Navigation Arrows (shown on hover if multiple images) */}
        {images.length > 1 && (
          <div
            className={`absolute inset-x-2.5 top-1/2 -translate-y-1/2 flex justify-between pointer-events-none transition-opacity duration-200 z-10 ${
              isHovered ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <button
              type="button"
              onClick={prevImage}
              aria-label="Previous image"
              className="w-8 h-8 rounded-full bg-white/85 backdrop-blur-md text-[#14231f] flex items-center justify-center pointer-events-auto hover:bg-white transition-transform hover:scale-110 shadow-sm border-0 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={nextImage}
              aria-label="Next image"
              className="w-8 h-8 rounded-full bg-white/85 backdrop-blur-md text-[#14231f] flex items-center justify-center pointer-events-auto hover:bg-white transition-transform hover:scale-110 shadow-sm border-0 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Carousel Dots Indicator */}
        {images.length > 1 && (
          <div className="absolute bottom-3 inset-x-0 flex justify-center gap-1.5 pointer-events-none z-10">
            {images.map((_, idx) => (
              <span
                key={idx}
                className={`w-1.5 h-1.5 rounded-full transition-all ${
                  idx === currentImageIndex ? 'bg-white w-4' : 'bg-white/60'
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Body Information */}
      <div className="pt-4 px-2.5 pb-2">
        {/* Tags & Rating Row */}
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex flex-wrap gap-1.5">
            {tags.slice(0, 2).map((tag, idx) => (
              <span
                key={idx}
                className="text-[11px] font-medium bg-[#f6f3ec] text-[#52625c] px-2.5 py-0.5 rounded-full border border-[#efeadd]"
              >
                {tag}
              </span>
            ))}
          </div>
          <div className="flex items-center gap-1 text-[13px] font-semibold text-[#14231f]">
            <Star className="w-3.5 h-3.5 fill-[#e0a030] text-[#e0a030]" />
            <span>{rating}</span>
          </div>
        </div>

        {/* Property Title (Soft Fraunces Serif) */}
        <h3 className="font-serif text-[19px] font-semibold leading-tight text-[#14231f] group-hover:text-[#0e6b57] transition-colors line-clamp-1 mb-1">
          {title}
        </h3>

        {/* Location Subtitle */}
        <p className="text-[14px] text-[#52625c] mb-3.5 line-clamp-1">
          {location}
        </p>

        {/* Specifications Strip (Beds, Baths, Sqft) */}
        <div className="flex items-center gap-3.5 text-[13px] text-[#52625c] pb-3.5 border-b border-[#efeadd]">
          <span className="flex items-center gap-1 font-medium">
            <Bed className="w-4 h-4 text-[#52625c]" />
            {beds} bed
          </span>
          <span className="flex items-center gap-1 font-medium">
            <Bath className="w-4 h-4 text-[#52625c]" />
            {baths} bath
          </span>
          <span className="flex items-center gap-1 font-medium">
            <Maximize2 className="w-3.5 h-3.5 text-[#52625c]" />
            {sqft.toLocaleString()} sqft
          </span>
        </div>

        {/* Price & Action Button Footer */}
        <div className="flex items-center justify-between pt-3.5">
          <div>
            <span className="text-[19px] font-semibold text-[#14231f]">
              ৳ {pricePerMonth.toLocaleString()}
            </span>
            <span className="text-[12px] text-[#52625c] ml-1">/ month</span>
          </div>

          <Link
            href={`/agreement?propertyId=${id}`}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0e6b57] text-white text-[13px] font-semibold hover:bg-[#0b5a49] active:scale-95 transition-all shadow-xs"
          >
            <span>View</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </motion.div>
  );
}

/**
 * PlaceCardSkeleton Component
 * Animated skeleton matching exact card-22 geometry and shimmer effect.
 */
export function PlaceCardSkeleton() {
  return (
    <div className="bg-white rounded-[28px] border border-[#e8e3d6] p-3 shadow-xs flex flex-col justify-between h-full">
      {/* Photo Skeleton */}
      <div className="relative h-[240px] rounded-[22px] overflow-hidden bg-[#efeadd] animate-shimmer">
        {/* Floating badge skeleton */}
        <div className="absolute left-3.5 top-3.5 w-20 h-6 rounded-full bg-white/70" />
        <div className="absolute right-3.5 top-3.5 w-10 h-10 rounded-full bg-white/70" />
      </div>

      {/* Body Skeleton */}
      <div className="pt-4 px-2.5 pb-2">
        {/* Tags & Rating */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex gap-1.5">
            <div className="w-14 h-5 rounded-full bg-[#efeadd] animate-shimmer" />
            <div className="w-16 h-5 rounded-full bg-[#efeadd] animate-shimmer" />
          </div>
          <div className="w-10 h-5 rounded-full bg-[#efeadd] animate-shimmer" />
        </div>

        {/* Title & Location Lines */}
        <div className="h-5 w-4/5 rounded-full bg-[#efeadd] animate-shimmer mb-2.5" />
        <div className="h-4 w-1/2 rounded-full bg-[#efeadd] animate-shimmer mb-4" />

        {/* Specs Strip */}
        <div className="flex gap-4 pb-3.5 border-b border-[#efeadd]">
          <div className="h-4 w-14 rounded-full bg-[#efeadd] animate-shimmer" />
          <div className="h-4 w-14 rounded-full bg-[#efeadd] animate-shimmer" />
          <div className="h-4 w-16 rounded-full bg-[#efeadd] animate-shimmer" />
        </div>

        {/* Price & CTA */}
        <div className="flex items-center justify-between pt-3.5">
          <div className="h-6 w-24 rounded-full bg-[#efeadd] animate-shimmer" />
          <div className="h-9 w-20 rounded-full bg-[#efeadd] animate-shimmer" />
        </div>
      </div>
    </div>
  );
}

export default PlaceCard;
