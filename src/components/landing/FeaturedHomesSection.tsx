"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Sparkles, ArrowRight, ShieldCheck } from "lucide-react";
import { mockListings } from "@/data/mockData";
import { PlaceCard } from "@/components/ui/card-22";

export function FeaturedHomesSection() {
  // Select 3 prominent diverse properties from mockData across Dhanmondi, Gulshan, and Mirpur
  const featuredProperties = [
    mockListings[0], // Sunlit 3-bed in Dhanmondi (prop-1)
    mockListings[1], // Quiet family flat near the lake in Gulshan (prop-2)
    mockListings[4], // Cozy 2-bed near Metro Rail in Mirpur DOHS (prop-5)
  ].filter(Boolean);

  return (
    <section className="py-20 sm:py-28 bg-[#efeadd]/30 border-y border-[#e8e3d6]/60 overflow-hidden">
      <div className="max-w-[1240px] mx-auto px-6 sm:px-10">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 sm:mb-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-2xl text-left"
          >
            <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider uppercase text-[#0b5a49] bg-[#dcebe4] px-3.5 py-1.5 rounded-full mb-3 shadow-2xs">
              <Sparkles className="w-3.5 h-3.5 text-[#0e6b57]" />
              Verified Dhaka Rentals
            </div>
            <h2 className="font-serif font-semibold text-3xl sm:text-4xl text-[#14231f] tracking-tight mb-3">
              Homes ready for digital tenancy
            </h2>
            <p className="text-base sm:text-lg text-[#52625c] leading-relaxed">
              Explore verified Dhaka apartments with pre-checked ownership,
              bilingual agreements, and cryptographic deposit protection.
            </p>
          </motion.div>

          {/* Link to all listings */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.5, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
          >
            <Link
              href="/listings"
              className="inline-flex items-center gap-2 font-semibold text-sm sm:text-[15px] text-[#0e6b57] hover:text-[#0b5a49] bg-white border border-[#e1dbc9] hover:border-[#0e6b57] px-5 py-3 rounded-full transition-all shadow-2xs hover:shadow-xs active:scale-[0.98]"
            >
              <span>View all 20+ homes</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </motion.div>
        </div>

        {/* 3-Column Property Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {featuredProperties.map((property, idx) => (
            <motion.div
              key={property.id}
              initial={{ opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{
                duration: 0.45,
                delay: idx * 0.12,
                ease: [0.16, 1, 0.3, 1],
              }}
              whileHover={{ y: -6 }}
              className="h-full flex flex-col"
            >
              <PlaceCard
                id={property.id}
                title={property.title}
                location={property.location}
                beds={property.beds}
                baths={property.baths}
                sqft={property.sqft}
                pricePerMonth={property.rent}
                rating={property.rating}
                tags={property.tags ?? []}
                images={property.images ?? []}
                isVerified={property.verified}
                isPriority={idx === 0}
              />
            </motion.div>
          ))}
        </div>

        {/* Bottom Trust Micro-banner */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="mt-12 text-center"
        >
          <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white border border-[#e8e3d6] text-xs sm:text-sm text-[#52625c] shadow-2xs">
            <ShieldCheck className="w-4 h-4 text-[#0e6b57]" />
            <span>Every listing is verified by Rent_A_Basa admin with title check</span>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
