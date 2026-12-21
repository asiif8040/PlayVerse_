"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { getGameById } from "@playverse/game-registry";
import { useProgressionStore } from "@/stores/useProgressionStore";
import { SectionHeader } from "@/components/home/SectionHeader";
import { GameSection } from "@/components/home/GameSection";
import { StaggerGroup, StaggerItem } from "@/components/motion/SwissMotion";

export function ContinuePlayingSection() {
  const { recentGames, highScores } = useProgressionStore();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || recentGames.length === 0) return null;

  return (
    <GameSection variant="white">
      <SectionHeader
        index="07"
        eyebrow="Resume"
        title="Recently Played"
        subtitle="Continue directly from your last session."
      />
      <StaggerGroup className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {recentGames.slice(0, 3).map((entry) => {
          const g = getGameById(entry.gameId);
          if (!g) return null;
          const best = highScores[g.id];
          return (
            <StaggerItem key={g.id}>
              <div className="group flex items-center gap-4 border-b border-[#111111]/20 pb-4">
                <img
                  src={g.thumbnailUrl}
                  alt={g.title}
                  className="h-16 w-24 object-cover shrink-0 bg-[#111111]"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base font-bold uppercase tracking-[-0.02em] text-[#111111] group-hover:text-[#D92B2B] transition-colors">
                    {g.title}
                  </p>
                  <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#777777]">
                    {entry.mode.replace("_", " ")}
                    {best ? ` · Best ${best}` : ""}
                  </p>
                </div>
                <Link
                  href={`/play/${g.slug}?mode=${entry.mode}`}
                  className="inline-flex items-center gap-1 bg-[#D92B2B] px-3 py-2 text-[10px] font-bold uppercase tracking-[0.12em] text-white hover:bg-[#111111] transition-colors shrink-0"
                >
                  Play
                  <ArrowUpRight className="h-3 w-3" />
                </Link>
              </div>
            </StaggerItem>
          );
        })}
      </StaggerGroup>
    </GameSection>
  );
}
