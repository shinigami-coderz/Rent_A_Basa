"use client";

import React from "react";
import { motion } from "framer-motion";
import { AlertCircle, FileX2, History } from "lucide-react";

const problems = [
  {
    icon: AlertCircle,
    title: "Tenants lose deposits",
    description:
      "No shared record of the flat’s condition at move-in, so deductions are hard to challenge.",
    accentColor: "group-hover:text-[#e0a030]",
  },
  {
    icon: FileX2,
    title: "Landlords can’t prove damage",
    description:
      "Without dated evidence, genuine damage claims become one person’s word against another’s.",
    accentColor: "group-hover:text-[#9cc2b3]",
  },
  {
    icon: History,
    title: "Terms get forgotten",
    description:
      "Notice periods, rent increases and payment history are easy to dispute.",
    accentColor: "group-hover:text-[#dcebe4]",
  },
];

export function ProblemSection() {
  return (
    <section className="bg-[#14231f] text-[#f6f3ec] py-20 sm:py-28 overflow-hidden">
      <div className="max-w-[1240px] mx-auto px-6 sm:px-10">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 22 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-3xl mb-12 sm:mb-16"
        >
          <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider uppercase text-[#9cc2b3] bg-[#233831] px-3 py-1 rounded-full mb-4">
            The problem with paper tenancies
          </div>
          <h2 className="font-serif font-semibold text-3xl sm:text-4xl lg:text-[44px] leading-[1.15] mb-5 tracking-tight">
            Most tenancies run on paper, promises and phone calls.
          </h2>
          <p className="text-lg sm:text-xl text-[#b9c7c1] leading-relaxed">
            So when it’s time to move out, nobody can prove what the flat looked
            like on day one.
          </p>
        </motion.div>

        {/* Problem Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-7">
          {problems.map((item, index) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{
                  duration: 0.5,
                  delay: index * 0.12,
                  ease: [0.16, 1, 0.3, 1],
                }}
                whileHover={{
                  y: -8,
                  borderColor: "#3d5c52",
                  transition: { duration: 0.25, ease: [0.16, 1, 0.3, 1] },
                }}
                className="group border border-[#2a3f38] bg-[#1a2d28]/40 hover:bg-[#1a2d28]/80 transition-colors rounded-[24px] p-8 sm:p-10 flex flex-col justify-between cursor-default shadow-xs hover:shadow-[0_20px_40px_rgba(0,0,0,0.25)]"
              >
                <div>
                  <div className="w-12 h-12 rounded-xl bg-[#233831] group-hover:bg-[#2e4a41] flex items-center justify-center text-[#9cc2b3] group-hover:scale-110 mb-6 transition-all duration-300">
                    <Icon className="w-6 h-6" />
                  </div>
                  <h3
                    className={`font-serif text-xl sm:text-[22px] font-semibold text-[#f6f3ec] mb-3 transition-colors ${item.accentColor}`}
                  >
                    {item.title}
                  </h3>
                  <p className="text-[#b9c7c1] group-hover:text-[#dcebe4] transition-colors text-[15px] sm:text-base leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
