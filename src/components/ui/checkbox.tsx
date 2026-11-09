import * as React from "react";
import { cn } from "@/lib/utils";

export interface CheckboxProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  sublabel?: string;
}

const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  ({ className, label, sublabel, id, ...props }, ref) => {
    return (
      <label
        htmlFor={id}
        className={cn(
          "flex items-start gap-3 text-[15px] cursor-pointer select-none group",
          className
        )}
      >
        <input
          type="checkbox"
          id={id}
          ref={ref}
          className="w-[18px] h-[18px] accent-[#0e6b57] mt-0.5 cursor-pointer rounded"
          {...props}
        />
        {(label || sublabel) && (
          <div className="flex-1 leading-snug">
            {label && <span className="text-[#14231f] group-hover:text-[#0e6b57] transition-colors">{label}</span>}
            {sublabel && (
              <span className="block text-[13px] text-[#52625c] mt-0.5">
                {sublabel}
              </span>
            )}
          </div>
        )}
      </label>
    );
  }
);
Checkbox.displayName = "Checkbox";

export { Checkbox };
