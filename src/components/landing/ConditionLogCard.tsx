"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ShieldCheck, CheckCircle2, Clock, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { mockListings } from "@/data/mockData";

export function ConditionLogCard() {
  const property = mockListings[0]; // Sunlit 3-bed in Dhanmondi

  const rooms = [
    {
      title: "Living room",
      subtitle: "Photos + note · Wall paint: good",
      photoCount: 4,
      image: property?.images?.[0] || "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=400&q=80",
      status: "signed",
    },
    {
      title: "Kitchen",
      subtitle: "Photos + note · Sink tap: minor drip",
      photoCount: 3,
      image: property?.images?.[1] || "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=400&q=80",
      status: "signed",
    },
    {
      title: "Bathroom",
      subtitle: "Photos + note · Awaiting tenant sign",
      photoCount: 2,
      image: property?.images?.[2] || "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=400&q=80",
      status: "pending",
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 24, scale: 0.98 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, margin: "-40px" }}
      whileHover={{ y: -6, boxShadow: "0 30px 70px rgba(20,35,31,0.11)" }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className="w-full max-w-[520px] bg-white border border-[#e8e3d6] rounded-[28px] p-6 sm:p-8 shadow-[0_24px_60px_rgba(20,35,31,0.07)] transition-all"
    >
      {/* Header with real mock property context */}
      <div className="flex items-start justify-between gap-3 mb-5">
        <div>
          <h3 className="font-serif text-xl font-semibold text-[#14231f]">
            Move-in condition log
          </h3>
          <Link
            href={`/listings/${property.id}`}
            className="inline-flex items-center gap-1.5 text-xs text-[#52625c] hover:text-[#0e6b57] transition-colors mt-0.5"
          >
            <MapPin className="w-3.5 h-3.5 text-[#0e6b57]" />
            <span>{property.title} · {property.area}</span>
          </Link>
        </div>
        <Badge
          variant="verified"
          className="gap-1.5 py-1 px-3 text-xs font-semibold bg-[#dcebe4] text-[#0b5a49] border-none shrink-0"
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          Confirmed by both
        </Badge>
      </div>

      {/* Room condition items */}
      <div className="flex flex-col gap-3.5">
        {rooms.map((room, idx) => (
          <motion.div
            key={room.title}
            initial={{ opacity: 0, x: -10 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{
              duration: 0.35,
              delay: 0.15 + idx * 0.08,
              ease: [0.16, 1, 0.3, 1],
            }}
            whileHover={{ x: 4, backgroundColor: "#ffffff" }}
            className="flex items-center gap-4 p-3.5 sm:p-4 rounded-2xl bg-[#f6f3ec] border border-[#efeadd]/70 hover:border-[#0e6b57]/40 hover:shadow-xs transition-all cursor-default group"
          >
            {/* Real photo thumbnail preview */}
            <div className="relative w-12 h-12 rounded-[10px] overflow-hidden bg-[#c9d9d1] shrink-0 border border-black/5 group-hover:scale-105 transition-transform">
              <img
                src={room.image}
                alt={room.title}
                className="w-full h-full object-cover"
                loading="lazy"
              />
              <span className="absolute bottom-0.5 right-0.5 bg-black/60 text-white text-[9px] px-1 rounded-sm font-mono">
                📸 {room.photoCount}
              </span>
            </div>

            <div className="flex-1 min-w-0">
              <div className="font-semibold text-[15px] text-[#14231f] group-hover:text-[#0e6b57] transition-colors truncate">
                {room.title}
              </div>
              <div className="text-xs sm:text-[13px] text-[#52625c] truncate">
                {room.subtitle}
              </div>
            </div>

            {room.status === "signed" ? (
              <div className="inline-flex items-center gap-1 text-xs font-semibold text-[#0b5a49] shrink-0 bg-[#dcebe4]/70 px-2.5 py-1 rounded-full">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Signed
              </div>
            ) : (
              <div className="inline-flex items-center gap-1 text-xs font-semibold text-[#8a5a00] shrink-0 bg-[#f1e4c8] px-2.5 py-1 rounded-full">
                <Clock className="w-3 h-3" />
                Pending
              </div>
            )}
          </motion.div>
        ))}
      </div>

      {/* Blockchain fingerprint footer */}
      <div className="mt-5 pt-4 border-t border-dashed border-[#e8e3d6] flex items-center justify-between text-xs font-mono text-[#52625c]">
        <span className="truncate">
          Record fingerprint ·{" "}
          <span className="text-[#0e6b57] font-semibold">0x9f3a…c71e</span>
        </span>
        <span className="shrink-0 inline-flex items-center gap-1.5 text-[11px] font-sans font-medium text-[#0b5a49] bg-[#dcebe4] px-2.5 py-0.5 rounded-full ml-2">
          <span className="w-1.5 h-1.5 rounded-full bg-[#0e6b57] animate-pulse" />
          anchored on-chain
        </span>
      </div>
    </motion.div>
  );
}
