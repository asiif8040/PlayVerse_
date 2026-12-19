"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "outline";
  size?: "sm" | "md" | "lg" | "icon";
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", ...props }, ref) => {
    const variants: Record<NonNullable<ButtonProps["variant"]>, string> = {
      primary:
        "bg-[#171717] text-white hover:bg-[#2E2E2E] border border-[#171717]",
      secondary:
        "bg-[#F7F7F5] text-[#171717] hover:bg-[#EFEFED] border border-[#E7E5E4]",
      outline:
        "bg-white text-[#171717] hover:bg-[#FAFAF9] border border-[#E7E5E4]",
      ghost:
        "bg-transparent text-[#525252] hover:bg-[#F7F7F5] hover:text-[#171717]",
      danger:
        "bg-[#DC2626] text-white hover:bg-[#B91C1C] border border-[#DC2626]",
    };

    const sizes: Record<NonNullable<ButtonProps["size"]>, string> = {
      sm: "h-8 px-3 text-xs rounded-lg gap-1.5",
      md: "h-9 px-4 text-sm rounded-lg gap-2",
      lg: "h-11 px-5 text-sm rounded-xl gap-2",
      icon: "h-9 w-9 rounded-lg",
    };

    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex items-center justify-center font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#171717]/30 disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
