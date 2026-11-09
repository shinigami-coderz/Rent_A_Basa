import * as React from "react";
import { cn } from "@/lib/utils";

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex w-full rounded-[14px] border border-[#e1dbc9] bg-white px-4 py-3 text-[15px] text-[#14231f] ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-[#52625c]/60 focus-visible:outline-none focus-visible:border-[#0e6b57] focus-visible:ring-1 focus-visible:ring-[#0e6b57] disabled:cursor-not-allowed disabled:bg-[#f6f3ec] disabled:text-[#52625c] transition-colors",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export { Input };
