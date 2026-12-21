import * as React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "primary" | "secondary" | "success" | "warning" | "danger";
}

export function Badge({ className, variant = "default", ...props }: BadgeProps) {
  const variants: Record<NonNullable<BadgeProps["variant"]>, string> = {
    default: "bg-[#F5F5F2] text-[#242424] border-[#E2E2DC]",
    primary: "bg-[#D92B2B] text-white border-[#D92B2B]",
    secondary: "bg-[#111111] text-white border-[#111111]",
    success: "bg-[#F5F5F2] text-[#111111] border-[#111111]",
    warning: "bg-amber-50 text-amber-900 border-amber-300",
    danger: "bg-[#D92B2B] text-white border-[#D92B2B]",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-none border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em]",
        variants[variant],
        className
      )}
      {...props}
    />
  );
}
