import * as React from "react";
import { cn } from "@/lib/utils";

export type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement>;

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        className={cn(
          "flex min-h-[80px] w-full rounded-[14px] border border-[#e1dbc9] bg-white px-4 py-3 text-[15px] text-[#14231f] placeholder:text-[#52625c]/60 focus-visible:outline-none focus-visible:border-[#0e6b57] focus-visible:ring-1 focus-visible:ring-[#0e6b57] disabled:cursor-not-allowed disabled:bg-[#f6f3ec] disabled:text-[#52625c] transition-colors resize-none",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Textarea.displayName = "Textarea";

export { Textarea };
