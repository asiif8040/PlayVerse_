"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Reveal } from "@/components/motion/SwissMotion";

interface SectionHeaderProps {
  index?: string;
  eyebrow?: string;
  title: string;
  subtitle?: string;
  href?: string;
  linkLabel?: string;
  dark?: boolean;
}

export function SectionHeader({
  index,
  eyebrow,
  title,
  subtitle,
  href,
  linkLabel = "See All",
  dark = false,
}: SectionHeaderProps) {
  return (
    <Reveal
      preset="reveal-up"
      className={`flex flex-col gap-4 pb-6 border-b-2 sm:flex-row sm:items-end sm:justify-between ${
        dark ? "border-white/20" : "border-[#111111]"
      }`}
    >
      <div className="space-y-2">
        {(index || eyebrow) && (
          <div className="flex items-center gap-2.5">
            {index && (
              <span className="text-[11px] font-bold tabular-nums tracking-[0.14em] text-[#D92B2B]">
                {index}
              </span>
            )}
            {index && eyebrow && (
              <span
                className={`text-[11px] ${
                  dark ? "text-white/30" : "text-[#777777]"
                }`}
              >
                /
              </span>
            )}
            {eyebrow && (
              <span
                className={`text-[11px] font-bold uppercase tracking-[0.16em] ${
                  dark ? "text-white/60" : "text-[#777777]"
                }`}
              >
                {eyebrow}
              </span>
            )}
          </div>
        )}
        <h2
          className={`text-3xl sm:text-4xl lg:text-[42px] font-bold uppercase tracking-[-0.03em] leading-[0.98] ${
            dark ? "text-white" : "text-[#111111]"
          }`}
        >
          {title}
        </h2>
        {subtitle && (
          <p
            className={`max-w-xl text-sm leading-relaxed pt-1 ${
              dark ? "text-white/60" : "text-[#777777]"
            }`}
          >
            {subtitle}
          </p>
        )}
      </div>

      {href && (
        <Link
          href={href}
          className={`group inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] transition-colors shrink-0 ${
            dark
              ? "text-white hover:text-[#D92B2B]"
              : "text-[#111111] hover:text-[#D92B2B]"
          }`}
        >
          <span>{linkLabel}</span>
          <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
        </Link>
      )}
    </Reveal>
  );
}
