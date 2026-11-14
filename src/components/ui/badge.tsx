import * as React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "verified" | "amber" | "outline" | "draft";
}

function Badge({ className, variant = "default", ...props }: BadgeProps) {
  return (
    <div
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
        {
          "bg-[#0e6b57] text-white": variant === "default",
          "bg-white text-[#0b5a49] border border-[#dcebe4] shadow-sm": variant === "verified",
          "bg-[#f1e4c8] text-[#7a4e00]": variant === "amber" || variant === "draft",
          "border border-[#e1dbc9] text-[#14231f]": variant === "outline",
        },
        className
      )}
      {...props}
    />
  );
}

export { Badge };
