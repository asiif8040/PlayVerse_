"use client";

import * as React from "react";
import Link from "next/link";
import { Play, Flame, Sparkles } from "lucide-react";
import { getGameById } from "@playverse/game-registry";
import { useProgressionStore, xpForLevel } from "@/stores/useProgressionStore";
import { Badge } from "@/components/ui/badge";

export function ContinuePlayingSection() {
  const { recentGames, level, xp, streakDays, highScores } = useProgressionStore();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  const needed = xpForLevel(level);
  const pct = Math.min(100, Math.round((xp / needed) * 100));

  return (
    <section className="space-y-4">
      {/* Player Progression Strip */}
      <div className="rounded-2xl border border-slate-800/80 bg-[#0E131F] p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 text-sm font-black text-white">
            Lv.{level}
          </div>
          <div>
            <p className="text-xs font-semibold text-white flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-cyan-400" />
              Player Progression
            </p>
            <div className="mt-1 flex items-center gap-2">
              <div className="h-2 w-36 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-blue-500 to-violet-500"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <span className="text-[11px] font-mono text-slate-400">
                {xp}/{needed} XP
              </span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="warning">
            <Flame className="h-3 w-3" />
            {streakDays} day streak
          </Badge>
        </div>
      </div>

      {/* Continue Playing */}
      {recentGames.length > 0 && (
        <div>
          <h2 className="text-lg font-bold text-white mb-3">Continue Playing</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {recentGames.slice(0, 4).map((entry) => {
              const g = getGameById(entry.gameId);
              if (!g) return null;
              const best = highScores[g.id];
              return (
                <Link
                  key={g.id}
                  href={`/play/${g.slug}?mode=${entry.mode}`}
                  className="flex items-center gap-3 rounded-2xl border border-slate-800 bg-[#0E131F] p-3 hover:border-blue-500/50 transition-colors"
                >
                  <img
                    src={g.thumbnailUrl}
                    alt={g.title}
                    className="h-12 w-16 rounded-xl object-cover shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-white">{g.title}</p>
                    <p className="text-[11px] text-slate-400">
                      {entry.mode.replace("_", " ")}
                      {best ? ` • Best: ${best}` : ""}
                    </p>
                  </div>
                  <Play className="h-4 w-4 text-blue-400 shrink-0" />
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
