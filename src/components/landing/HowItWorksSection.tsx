"use client";

import React from "react";
import { motion } from "framer-motion";
import { Search, FileText, Home, CheckCircle2 } from "lucide-react";

const steps = [
  {
    step: "01",
    name: "Find",
    description: "Browse verified listings or post a vacancy.",
    icon: Search,
  },
  {
    step: "02",
    name: "Agree",
    description: "Confirm terms. AI turns them into a contract.",
    icon: FileText,
  },
  {
    step: "03",
    name: "Live",
    description: "Log condition, rent and repairs with photos.",
    icon: Home,
  },
  {
    step: "04",
    name: "Move out",
    description: "Compare photos and settle the deposit.",
    icon: CheckCircle2,
  },
];

export function HowItWorksSection() {
  return (
    <section id="how" className="py-20 sm:py-28 bg-[#f6f3ec] overflow-hidden">
      <div className="max-w-[1240px] mx-auto px-6 sm:px-10">
        {/* Section Heading */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="text-left mb-12 sm:mb-16"
        >
          <div className="inline-flex items-center text-xs font-semibold tracking-wider uppercase text-[#0b5a49] bg-[#dcebe4] px-3.5 py-1.5 rounded-full mb-3">
            Tenancy Lifecycle
          </div>
          <h2 className="font-serif font-semibold text-3xl sm:text-4xl text-[#14231f] tracking-tight">
            How Rent_A_Basa works
          </h2>
        </motion.div>

        {/* 4 Steps Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10">
          {steps.map((item, index) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{
                  duration: 0.45,
                  delay: index * 0.1,
                  ease: [0.16, 1, 0.3, 1],
                }}
                whileHover={{
                  y: -6,
                  transition: { duration: 0.2, ease: [0.16, 1, 0.3, 1] },
                }}
                className="flex flex-col text-left group p-5 rounded-2xl hover:bg-white/70 hover:shadow-sm border border-transparent hover:border-[#e8e3d6] transition-all cursor-default"
              >
                {/* Step Number & Icon Badge */}
                <div className="flex items-center justify-between mb-5">
                  <div className="w-[60px] h-[60px] rounded-[20px] bg-[#dcebe4] group-hover:bg-[#c9d9d1] flex items-center justify-center text-[#0b5a49] group-hover:scale-105 group-hover:rotate-1 transition-all duration-300">
                    <Icon className="w-7 h-7 stroke-[1.8]" />
                  </div>
                  <span className="font-mono text-sm font-semibold text-[#52625c]/50 group-hover:text-[#0e6b57] transition-colors">
                    {item.step}
                  </span>
                </div>

                {/* Step Name */}
                <h3 className="font-serif text-2xl font-semibold text-[#14231f] group-hover:text-[#0e6b57] mb-2 tracking-tight transition-colors">
                  {item.name}
                </h3>

                {/* Description */}
                <p className="text-[#52625c] text-base leading-relaxed">
                  {item.description}
                </p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
