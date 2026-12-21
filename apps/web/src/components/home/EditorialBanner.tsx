"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Reveal } from "@/components/motion/SwissMotion";
import { Button } from "@/components/ui/button";

interface EditorialBannerProps {
  eyebrow?: string;
  headline: string;
  description?: string;
  ctaLabel: string;
  ctaHref: string;
  secondaryLabel?: string;
  secondaryHref?: string;
}

export function EditorialBanner({
  eyebrow = "PLAYVERSE",
  headline,
  description,
  ctaLabel,
  ctaHref,
  secondaryLabel,
  secondaryHref,
}: EditorialBannerProps) {
  return (
    <section className="bg-[#111111] text-white border-t border-white/15 py-20 sm:py-28">
      <div className="pv-container">
        <Reveal preset="reveal-up" className="grid gap-10 lg:grid-cols-12 items-end">
          <div className="lg:col-span-8 space-y-4">
            <div className="flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.18em]">
              <span className="inline-block h-2.5 w-2.5 bg-[#D92B2B]" />
              <span className="text-white/60">{eyebrow}</span>
            </div>
            <h2 className="text-4xl sm:text-6xl lg:text-7xl font-bold uppercase tracking-[-0.04em] leading-[0.94]">
              {headline}
            </h2>
            {description && (
              <p className="max-w-lg text-sm sm:text-base text-white/65 leading-relaxed pt-2">
                {description}
              </p>
            )}
          </div>
          <div className="lg:col-span-4 flex flex-wrap lg:justify-end gap-3">
            <Link href={ctaHref}>
              <Button variant="primary" size="lg">
                {ctaLabel}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            {secondaryLabel && secondaryHref && (
              <Link href={secondaryHref}>
                <Button
                  size="lg"
                  variant="ghost"
                  className="text-white border border-white/30 hover:bg-white hover:text-[#111111]"
                >
                  {secondaryLabel}
                </Button>
              </Link>
            )}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
