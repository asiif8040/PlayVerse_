"use client";

import * as React from "react";
import type { BotDifficulty, GameConfig, PlayMode } from "@playverse/shared-types";
import { User, Bot, Globe, Lock, Users, ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface GameModeSelectorProps {
  game: GameConfig;
  difficulty: BotDifficulty;
  onDifficultyChange: (d: BotDifficulty) => void;
  onSelectMode: (mode: PlayMode) => void;
}

const MODE_META: Record<
  PlayMode,
  {
    title: string;
    subtitle: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  SOLO: {
    title: "Solo",
    subtitle: "Play at your own pace without waiting.",
    icon: User,
  },
  VS_AI: {
    title: "Play Against AI",
    subtitle: "Challenge computer opponents with selectable difficulty.",
    icon: Bot,
  },
  ONLINE: {
    title: "Online Multiplayer",
    subtitle: "Find real players online with optional bot fallback.",
    icon: Globe,
  },
  PRIVATE_ROOM: {
    title: "Private Room",
    subtitle: "Create an invite code or join a friend's room.",
    icon: Lock,
  },
  LOCAL_MULTIPLAYER: {
    title: "Local 2-Player",
    subtitle: "Share the same device with a friend.",
    icon: Users,
  },
};

export function GameModeSelector({
  game,
  difficulty,
  onDifficultyChange,
  onSelectMode,
}: GameModeSelectorProps) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 space-y-8">
      <div className="rounded-2xl border border-[#E7E5E4] bg-[#FAFAF9] p-5 sm:p-6 flex flex-col md:flex-row items-start md:items-center gap-6">
        <img
          src={game.thumbnailUrl}
          alt={game.title}
          className="h-28 w-full md:w-48 rounded-xl object-cover border border-[#E7E5E4] bg-white"
        />
        <div className="flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge>{game.category}</Badge>
            <Badge>{game.engine === "THREE_JS" ? "3D" : "2D"}</Badge>
            <Badge>{game.estimatedPlayTime}</Badge>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#171717]">
            {game.title}
          </h1>
          <p className="text-sm text-[#737373] leading-relaxed">{game.description}</p>
        </div>
      </div>

      {game.supportsAI && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E7E5E4] bg-white px-4 py-3">
          <span className="text-xs font-medium text-[#171717]">AI Difficulty</span>
          <div className="flex flex-wrap gap-1.5">
            {(["easy", "medium", "hard", "expert"] as const).map((d) => (
              <button
                key={d}
                onClick={() => onDifficultyChange(d)}
                className={cn(
                  "rounded-lg px-3 py-1 text-xs font-medium capitalize border transition-colors cursor-pointer",
                  difficulty === d
                    ? "border-[#171717] bg-[#171717] text-white"
                    : "border-[#E7E5E4] bg-white text-[#737373] hover:text-[#171717]"
                )}
              >
                {d}
              </button>
            ))}
          </div>
        </div>
      )}

      <div>
        <h2 className="text-sm font-semibold uppercase tracking-wider text-[#737373] mb-3">
          Choose Mode
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {game.supportedModes.map((mode) => {
            const meta = MODE_META[mode];
            const Icon = meta.icon;
            return (
              <button
                key={mode}
                onClick={() => onSelectMode(mode)}
                className="group flex items-start gap-4 rounded-2xl border border-[#E7E5E4] bg-white p-5 text-left transition-all hover:border-[#171717] hover:shadow-xs cursor-pointer"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F7F7F5] border border-[#E7E5E4] text-[#171717]">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-[#171717]">{meta.title}</h3>
                    <ArrowRight className="h-4 w-4 text-[#737373] group-hover:translate-x-0.5 group-hover:text-[#171717] transition-all" />
                  </div>
                  <p className="mt-1 text-xs text-[#737373] leading-relaxed">
                    {meta.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
