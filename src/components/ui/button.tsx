import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "dark" | "outline" | "ghost" | "link";
  size?: "default" | "sm" | "lg" | "icon";
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "default", size = "default", ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex items-center justify-center whitespace-nowrap rounded-full text-sm font-semibold ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 cursor-pointer active:scale-[0.98]",
          {
            "bg-[#0e6b57] text-white hover:bg-[#0b5a49] shadow-sm": variant === "default",
            "bg-[#14231f] text-[#f6f3ec] hover:bg-[#233832]": variant === "dark",
            "border border-[#e1dbc9] bg-white text-[#14231f] hover:border-[#0e6b57] hover:text-[#0e6b57]": variant === "outline",
            "bg-transparent text-[#14231f] hover:bg-[#efeadd]/60": variant === "ghost",
            "text-[#0e6b57] underline-offset-4 hover:underline p-0 h-auto": variant === "link",
          },
          {
            "h-11 px-6 py-2.5": size === "default",
            "h-9 px-4 text-xs": size === "sm",
            "h-14 px-8 text-base": size === "lg",
            "h-10 w-10 p-0 rounded-full": size === "icon",
          },
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button };
