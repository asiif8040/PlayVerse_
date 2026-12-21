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
        "bg-[#D92B2B] text-white hover:bg-[#B81E1E] border border-[#D92B2B] hover:border-[#B81E1E]",
      secondary:
        "bg-[#111111] text-white hover:bg-[#242424] border border-[#111111] hover:border-[#242424]",
      outline:
        "bg-transparent text-[#111111] hover:bg-[#111111] hover:text-white border border-[#111111]",
      ghost:
        "bg-transparent text-[#777777] hover:bg-[#F5F5F2] hover:text-[#111111]",
      danger:
        "bg-[#B81E1E] text-white hover:bg-[#991B1B] border border-[#B81E1E]",
    };

    const sizes: Record<NonNullable<ButtonProps["size"]>, string> = {
      sm: "h-8 px-3.5 text-[11px] uppercase tracking-[0.1em] rounded-none gap-1.5",
      md: "h-10 px-5 text-[11px] uppercase tracking-[0.12em] rounded-none gap-2",
      lg: "h-12 px-7 text-xs uppercase tracking-[0.14em] rounded-none gap-2.5",
      icon: "h-9 w-9 rounded-none",
    };

    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex items-center justify-center font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D92B2B]/40 disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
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
