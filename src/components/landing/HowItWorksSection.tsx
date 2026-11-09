import React from "react";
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
    <section id="how" className="py-20 sm:py-28 bg-[#f6f3ec]">
      <div className="max-w-[1240px] mx-auto px-6 sm:px-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10">
          {steps.map((item, index) => {
            const Icon = item.icon;
            return (
              <div key={index} className="flex flex-col text-left group">
                {/* Step Icon Badge */}
                <div className="w-[60px] h-[60px] rounded-[20px] bg-[#dcebe4] group-hover:bg-[#c9d9d1] flex items-center justify-center mb-5 text-[#0b5a49] transition-colors">
                  <Icon className="w-7 h-7 stroke-[1.8]" />
                </div>

                {/* Step Name */}
                <h3 className="font-serif text-2xl font-semibold text-[#14231f] mb-2 tracking-tight">
                  {item.name}
                </h3>

                {/* Description */}
                <p className="text-[#52625c] text-base leading-relaxed">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
