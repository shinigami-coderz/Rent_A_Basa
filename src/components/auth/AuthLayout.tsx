"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft, ShieldCheck, Globe } from "lucide-react";

interface AuthLayoutProps {
  children: React.ReactNode;
  title: string;
  subtitle: string;
}

export function AuthLayout({ children, title, subtitle }: AuthLayoutProps) {
  const [lang, setLang] = useState<"en" | "bn">("en");

  return (
    <div className="min-h-screen bg-[#f6f3ec] text-[#14231f] flex flex-col justify-between relative overflow-hidden py-8 sm:py-12 px-4 sm:px-6">
      {/* Top Navigation Strip */}
      <header className="max-w-[1240px] mx-auto w-full flex items-center justify-between mb-8">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#52625c] hover:text-[#0e6b57] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to home</span>
        </Link>

        {/* Brand Mark */}
        <Link
          href="/"
          className="font-serif text-2xl sm:text-[26px] font-semibold text-[#0e6b57] hover:opacity-85 transition-opacity inline-flex items-baseline gap-1.5"
        >
          <span>Rent_A_Basa</span>
          <span className="text-[17px] text-[#14231f] font-normal">ভাড়া</span>
        </Link>

        {/* Language Switcher */}
        <button
          type="button"
          onClick={() => setLang(lang === "en" ? "bn" : "en")}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#52625c] hover:text-[#0e6b57] bg-white border border-[#e1dbc9] px-3 py-1.5 rounded-full shadow-2xs transition-all cursor-pointer"
        >
          <Globe className="w-3.5 h-3.5 text-[#0e6b57]" />
          <span>{lang === "en" ? "English" : "বাংলা"}</span>
        </button>
      </header>

      {/* Main Content Card Container */}
      <main className="max-w-[480px] mx-auto w-full my-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="bg-white border border-[#e8e3d6] rounded-[32px] p-7 sm:p-10 shadow-[0_24px_60px_rgba(20,35,31,0.06)] text-left"
        >
          {/* Header */}
          <div className="mb-7">
            <h1 className="font-serif font-semibold text-2xl sm:text-3xl text-[#14231f] tracking-tight mb-2">
              {title}
            </h1>
            <p className="text-sm text-[#52625c] leading-relaxed">
              {subtitle}
            </p>
          </div>

          {/* Form Content */}
          {children}
        </motion.div>

        {/* Mandatory Legal & Product Disclaimer Pill */}
        <div className="mt-6 text-center text-xs text-[#52625c]/80 max-w-sm mx-auto leading-relaxed flex items-center justify-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#0e6b57] shrink-0" />
          <span>
            Records and evidence tool. Rent and deposits are tracked, never held.
          </span>
        </div>
      </main>

      {/* Footer */}
      <footer className="max-w-[1240px] mx-auto w-full text-center pt-8 text-xs text-[#52625c]">
        © Rent_A_Basa · Rental records and deposit tracker for Bangladesh
      </footer>
    </div>
  );
}
