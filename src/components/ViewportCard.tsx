'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { PlaceCard, PlaceCardProps, PlaceCardSkeleton } from '@/components/ui/card-22';

export interface ViewportCardProps extends PlaceCardProps {
  index: number;
}

/**
 * ViewportCard Component
 * Implements viewport-aware lazy loading:
 * The first row (index < 3) renders immediately.
 * Remaining cards load when intersecting within viewport + next row buffer (380px).
 * Displays a warm animated skeleton before the card reaches the buffer zone.
 */
export function ViewportCard(props: ViewportCardProps) {
  // First row (index 0, 1, 2) is always in screen on load
  const [shouldRenderCard, setShouldRenderCard] = useState(props.index < 3);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (shouldRenderCard) return;

    // Fallback if IntersectionObserver is unavailable in older environments
    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
      const timer = setTimeout(() => setShouldRenderCard(true), 100);
      return () => clearTimeout(timer);
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        // Intersecting within viewport + next row buffer (380px)
        if (entry.isIntersecting) {
          setShouldRenderCard(true);
          observer.disconnect();
        }
      },
      {
        // 380px bottom rootMargin preloads the next row immediately below the current viewport
        rootMargin: '0px 0px 380px 0px',
        threshold: 0.01,
      }
    );

    const currentRef = containerRef.current;
    if (currentRef) {
      observer.observe(currentRef);
    }

    return () => {
      if (currentRef) {
        observer.unobserve(currentRef);
      }
      observer.disconnect();
    };
  }, [shouldRenderCard]);

  return (
    <div ref={containerRef} className="h-full min-h-[460px]">
      {shouldRenderCard ? (
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{
            duration: 0.4,
            delay: (props.index % 3) * 0.07, // Stagger across the 3-column row
            ease: [0.16, 1, 0.3, 1],
          }}
          className="h-full"
        >
          <PlaceCard {...props} isPriority={props.index < 3} />
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
          className="h-full"
        >
          <PlaceCardSkeleton />
        </motion.div>
      )}
    </div>
  );
}

export default ViewportCard;
