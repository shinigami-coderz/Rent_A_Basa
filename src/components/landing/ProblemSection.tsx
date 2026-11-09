import React from "react";
import { AlertCircle, FileX2, History } from "lucide-react";

const problems = [
  {
    icon: AlertCircle,
    title: "Tenants lose deposits",
    description:
      "No shared record of the flat’s condition at move-in, so deductions are hard to challenge.",
  },
  {
    icon: FileX2,
    title: "Landlords can’t prove damage",
    description:
      "Without dated evidence, genuine damage claims become one person’s word against another’s.",
  },
  {
    icon: History,
    title: "Terms get forgotten",
    description:
      "Notice periods, rent increases and payment history are easy to dispute.",
  },
];

export function ProblemSection() {
  return (
    <section className="bg-[#14231f] text-[#f6f3ec] py-20 sm:py-28">
      <div className="max-w-[1240px] mx-auto px-6 sm:px-10">
        {/* Section Header */}
        <div className="max-w-3xl mb-12 sm:mb-16">
          <h2 className="font-serif font-semibold text-3xl sm:text-4xl lg:text-[44px] leading-[1.15] mb-5 tracking-tight">
            Most tenancies run on paper, promises and phone calls.
          </h2>
          <p className="text-lg sm:text-xl text-[#b9c7c1] leading-relaxed">
            So when it’s time to move out, nobody can prove what the flat looked
            like on day one.
          </p>
        </div>

        {/* Problem Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-7">
          {problems.map((item, index) => {
            const Icon = item.icon;
            return (
              <div
                key={index}
                className="border border-[#2a3f38] bg-[#1a2d28]/40 hover:bg-[#1a2d28]/70 transition-all rounded-[24px] p-8 sm:p-10 flex flex-col justify-between"
              >
                <div>
                  <div className="w-12 h-12 rounded-xl bg-[#233831] flex items-center justify-center text-[#9cc2b3] mb-6">
                    <Icon className="w-6 h-6" />
                  </div>
                  <h3 className="font-serif text-xl sm:text-[22px] font-semibold text-[#f6f3ec] mb-3">
                    {item.title}
                  </h3>
                  <p className="text-[#b9c7c1] text-[15px] sm:text-base leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
