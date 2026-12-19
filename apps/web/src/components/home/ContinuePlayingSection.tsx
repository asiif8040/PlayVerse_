"use client";

import * as React from "react";
import Link from "next/link";
import { getGameById } from "@playverse/game-registry";
import { useProgressionStore } from "@/stores/useProgressionStore";
import { SectionHeader } from "@/components/home/SectionHeader";

export function ContinuePlayingSection() {
  const { recentGames, highScores } = useProgressionStore();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || recentGames.length === 0) return null;

  return (
    <section className="border-t border-[#EAEAEA] bg-white py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-6">
        <SectionHeader title="Continue Playing" subtitle="Pick up right where you left off." />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {recentGames.slice(0, 3).map((entry) => {
            const g = getGameById(entry.gameId);
            if (!g) return null;
            const best = highScores[g.id];
            return (
              <div
                key={g.id}
                className="flex items-center gap-4 rounded-xl border border-[#EAEAEA] bg-white p-3.5 transition-colors hover:border-[#D4D4D4]"
              >
                <img
                  src={g.thumbnailUrl}
                  alt={g.title}
                  className="h-14 w-24 rounded-lg object-cover shrink-0 bg-[#F8F8F7]"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-[#171717]">{g.title}</p>
                  <p className="text-xs text-[#737373]">
                    {entry.mode.replace("_", " ")}
                    {best ? ` · Best ${best}` : ""}
                  </p>
                </div>
                <Link
                  href={`/play/${g.slug}?mode=${entry.mode}`}
                  className="rounded-lg bg-[#171717] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#2E2E2E] transition-colors shrink-0"
                >
                  Continue
                </Link>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
