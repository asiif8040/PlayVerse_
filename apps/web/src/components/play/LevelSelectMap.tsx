"use client";

import * as React from "react";
import { Lock, Star, Play } from "lucide-react";
import { useProgressionStore } from "@/stores/useProgressionStore";
import { cn } from "@/lib/utils";

export interface LevelNodeItem {
  level: number;
  name: string;
  subtitle: string;
  tag?: string;
}

interface LevelSelectMapProps {
  gameId: string;
  levels: LevelNodeItem[];
  selectedLevel: number;
  onSelectLevel: (level: number) => void;
}

export function LevelSelectMap({
  gameId,
  levels,
  selectedLevel,
  onSelectLevel,
}: LevelSelectMapProps) {
  const { unlockedLevels, levelStars } = useProgressionStore();
  const maxUnlocked = unlockedLevels[gameId] ?? 1;
  const starsMap = levelStars[gameId] ?? {};

  return (
    <div className="w-full rounded-2xl border border-[#E7E5E4] bg-white p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#737373]">
          Levels ({Math.min(maxUnlocked, levels.length)} / {levels.length} Unlocked)
        </h3>
        <span className="text-xs text-[#737373]">Select a stage</span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2 max-h-56 overflow-y-auto pr-1">
        {levels.map((lvl) => {
          const unlocked = lvl.level <= maxUnlocked;
          const stars = starsMap[lvl.level] ?? 0;
          const active = selectedLevel === lvl.level;

          return (
            <button
              key={lvl.level}
              disabled={!unlocked}
              onClick={() => onSelectLevel(lvl.level)}
              className={cn(
                "flex flex-col items-start justify-between rounded-xl border p-2.5 text-left transition-colors",
                unlocked
                  ? active
                    ? "border-[#171717] bg-[#F7F7F5] cursor-pointer"
                    : "border-[#E7E5E4] bg-white hover:border-[#D6D3D1] hover:bg-[#FAFAF9] cursor-pointer"
                  : "border-[#E7E5E4] bg-[#FAFAF9] opacity-50 cursor-not-allowed"
              )}
            >
              <div className="flex w-full items-center justify-between">
                <span className="text-xs font-semibold text-[#171717]">Lv.{lvl.level}</span>
                {unlocked ? (
                  <Play className="h-3 w-3 text-[#171717]" />
                ) : (
                  <Lock className="h-3 w-3 text-[#737373]" />
                )}
              </div>
              <p className="mt-1 text-[11px] font-medium text-[#171717] line-clamp-1">
                {lvl.name}
              </p>
              <p className="text-[10px] text-[#737373] line-clamp-1">{lvl.subtitle}</p>
              <div className="mt-1.5 flex gap-0.5">
                {[1, 2, 3].map((s) => (
                  <Star
                    key={s}
                    className={cn(
                      "h-3 w-3",
                      s <= stars ? "text-amber-500 fill-amber-500" : "text-[#E7E5E4]"
                    )}
                  />
                ))}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
