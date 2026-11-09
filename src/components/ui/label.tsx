import * as React from "react";
import { cn } from "@/lib/utils";

export interface LabelProps extends React.LabelHTMLAttributes<HTMLLabelElement> {
  required?: boolean;
}

const Label = React.forwardRef<HTMLLabelElement, LabelProps>(
  ({ className, children, required, ...props }, ref) => (
    <label
      ref={ref}
      className={cn(
        "block text-[13px] font-semibold tracking-[0.04em] text-[#3b4a45] mb-2 uppercase select-none",
        className
      )}
      {...props}
    >
      {children}
      {required && <span className="text-[#d9534f] ml-1">*</span>}
    </label>
  )
);
Label.displayName = "Label";

export { Label };
