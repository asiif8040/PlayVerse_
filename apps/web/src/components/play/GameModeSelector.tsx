"use client";

import * as React from "react";
import type { BotDifficulty, GameConfig, PlayMode } from "@playverse/shared-types";
import {
  User,
  Bot,
  Globe,
  Lock,
  Users,
  Clock,
  Sparkles,
  ArrowRight,
} from "lucide-react";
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
    accent: string;
  }
> = {
  SOLO: {
    title: "Solo Mode",
    subtitle: "Play independently at your own pace. No waiting required.",
    icon: User,
    accent: "from-cyan-500/20 to-blue-500/10 border-cyan-500/30 hover:border-cyan-400/60",
  },
  VS_AI: {
    title: "Play With Bot",
    subtitle: "Challenge intelligent AI opponents with selectable difficulty.",
    icon: Bot,
    accent: "from-violet-500/20 to-purple-500/10 border-violet-500/30 hover:border-violet-400/60",
  },
  ONLINE: {
    title: "Online Multiplayer",
    subtitle: "Smart matchmaking against real players with optional AI fallback.",
    icon: Globe,
    accent: "from-blue-500/20 to-indigo-500/10 border-blue-500/30 hover:border-blue-400/60",
  },
  PRIVATE_ROOM: {
    title: "Private Room",
    subtitle: "Create an invite code or join a friend's private match.",
    icon: Lock,
    accent: "from-emerald-500/20 to-teal-500/10 border-emerald-500/30 hover:border-emerald-400/60",
  },
  LOCAL_MULTIPLAYER: {
    title: "Local 2-Player",
    subtitle: "Pass-and-play together on the same screen.",
    icon: Users,
    accent: "from-amber-500/20 to-orange-500/10 border-amber-500/30 hover:border-amber-400/60",
  },
};

export function GameModeSelector({
  game,
  difficulty,
  onDifficultyChange,
  onSelectMode,
}: GameModeSelectorProps) {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 space-y-8">
      {/* Game Banner */}
      <div className="rounded-3xl border border-slate-800 bg-[#0E131F] p-5 sm:p-6 flex flex-col md:flex-row items-start md:items-center gap-6">
        <img
          src={game.thumbnailUrl}
          alt={game.title}
          className="h-32 w-full md:w-56 rounded-2xl object-cover border border-slate-800"
        />
        <div className="flex-1 space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="primary">{game.category}</Badge>
            <Badge variant="secondary">{game.engine.replace("_", " ")}</Badge>
            <Badge variant="default">
              <Clock className="h-3 w-3" />
              {game.estimatedPlayTime}
            </Badge>
            <Badge variant="default">
              <Sparkles className="h-3 w-3" />
              {game.difficulty}
            </Badge>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">{game.title}</h1>
          <p className="text-sm text-slate-300 leading-relaxed">{game.description}</p>
        </div>
      </div>

      {/* AI Difficulty Bar (only if game supports AI) */}
      {game.supportsAI && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-[#0E131F]/80 px-5 py-3.5">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-200">
            <Bot className="h-4 w-4 text-violet-400" />
            AI Bot Difficulty
          </div>
          <div className="flex flex-wrap gap-2">
            {(["easy", "medium", "hard", "expert"] as const).map((d) => (
              <button
                key={d}
                onClick={() => onDifficultyChange(d)}
                className={cn(
                  "rounded-xl px-3.5 py-1.5 text-xs font-semibold capitalize border transition-colors cursor-pointer",
                  difficulty === d
                    ? "border-violet-500 bg-violet-500/20 text-violet-200"
                    : "border-slate-800 bg-[#151C2C] text-slate-400 hover:text-white"
                )}
              >
                {d}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Mode Cards */}
      <div>
        <h2 className="text-lg font-bold text-white mb-4">Choose How to Play</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {game.supportedModes.map((mode) => {
            const meta = MODE_META[mode];
            const Icon = meta.icon;
            return (
              <button
                key={mode}
                onClick={() => onSelectMode(mode)}
                className={cn(
                  "group relative flex items-start gap-4 rounded-2xl border bg-gradient-to-br p-5 text-left transition-all duration-200 hover:-translate-y-0.5 cursor-pointer",
                  meta.accent
                )}
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-slate-950/70 border border-white/10 text-white">
                  <Icon className="h-6 w-6" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-bold text-white">{meta.title}</h3>
                    <ArrowRight className="h-4 w-4 text-slate-400 group-hover:translate-x-1 group-hover:text-white transition-all" />
                  </div>
                  <p className="mt-1 text-xs text-slate-300 leading-relaxed">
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
