import * as React from "react";
import { cn } from "@/lib/utils";

interface GameSectionProps {
  id?: string;
  children: React.ReactNode;
  variant?: "white" | "surface" | "dark";
  className?: string;
}

export function GameSection({
  id,
  children,
  variant = "white",
  className,
}: GameSectionProps) {
  const bg =
    variant === "dark"
      ? "bg-[#111111] text-white"
      : variant === "surface"
      ? "bg-[#F5F5F2] text-[#111111]"
      : "bg-white text-[#111111]";

  return (
    <section id={id} className={cn("py-16 sm:py-22 lg:py-28", bg, className)}>
      <div className="pv-container space-y-12">{children}</div>
    </section>
  );
}
