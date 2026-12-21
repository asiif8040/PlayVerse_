"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface CategoryCardProps {
  index?: string;
  title: string;
  href: string;
  thumbnailUrl: string;
  count: number;
  className?: string;
}

export function CategoryCard({
  index,
  title,
  href,
  thumbnailUrl,
  count,
  className,
}: CategoryCardProps) {
  return (
    <Link
      href={href}
      className={cn(
        "group relative block overflow-hidden bg-[#111111] min-h-[220px]",
        className
      )}
    >
      <img
        src={thumbnailUrl}
        alt={title}
        loading="lazy"
        className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06]"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#111111]/90 via-[#111111]/35 to-transparent" />

      <div className="relative z-10 flex h-full flex-col justify-between p-5 sm:p-6">
        <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.16em]">
          <span className="text-white/80 group-hover:text-[#D92B2B] transition-colors">
            {index ?? "—"}
          </span>
          <ArrowUpRight className="h-4 w-4 text-white transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </div>

        <div className="space-y-1">
          <p className="text-2xl sm:text-3xl font-bold uppercase tracking-[-0.03em] leading-none text-white">
            {title}
          </p>
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-white/70">
            {count} {count === 1 ? "Game" : "Games"}
          </p>
        </div>
      </div>
    </Link>
  );
}
