"use client";

import * as React from "react";
import type { BotDifficulty, GameConfig, PlayMode } from "@playverse/shared-types";
import {
  Pause,
  Play,
  RotateCcw,
  Settings,
  Maximize2,
  Minimize2,
  LogOut,
  Volume2,
  VolumeX,
  Bot,
  Trophy,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SettingsModal } from "@/components/ui/SettingsModal";
import { useProgressionStore } from "@/stores/useProgressionStore";
import { useUiStore } from "@/stores/useUiStore";
import { sfx } from "@/lib/audio/sfx";

interface SoloGameShellProps {
  game: GameConfig;
  mode: PlayMode;
  difficulty: BotDifficulty;
  onChangeDifficulty?: (d: BotDifficulty) => void;
  onExit: () => void;
  children: (ctx: {
    paused: boolean;
    difficulty: BotDifficulty;
    restartKey: number;
    soundVol: number;
    graphicsQuality: "low" | "medium" | "high";
    reportGameOver: (result: {
      score: number;
      won: boolean;
      summary: string;
    }) => void;
  }) => React.ReactNode;
}

export function SoloGameShell({
  game,
  mode,
  difficulty,
  onChangeDifficulty,
  onExit,
  children,
}: SoloGameShellProps) {
  const [paused, setPaused] = React.useState(false);
  const [restartKey, setRestartKey] = React.useState(0);
  const [settingsOpen, setSettingsOpen] = React.useState(false);
  const [isFullscreen, setIsFullscreen] = React.useState(false);
  const [gameOver, setGameOver] = React.useState<{
    score: number;
    won: boolean;
    summary: string;
    xpEarned: number;
  } | null>(null);

  const containerRef = React.useRef<HTMLDivElement>(null);
  const { settings, recordPlay, recordCompletion } = useProgressionStore();
  const { soundEnabled, toggleSound } = useUiStore();
  const soundVol = soundEnabled ? (settings.soundVolume / 100) * 0.2 : 0;

  React.useEffect(() => {
    recordPlay(game.id, mode);
  }, [game.id, mode, recordPlay]);

  const handleRestart = () => {
    setGameOver(null);
    setPaused(false);
    setRestartKey((k) => k + 1);
    sfx.click(soundVol);
  };

  const handleFullscreen = () => {
    if (!document.fullscreenElement && containerRef.current) {
      containerRef.current.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const reportGameOver = React.useCallback(
    (result: { score: number; won: boolean; summary: string }) => {
      const xpEarned = recordCompletion({
        gameId: game.id,
        score: result.score,
        won: result.won,
      });
      if (result.won) sfx.win(soundVol);
      else sfx.lose(soundVol);
      setGameOver({ ...result, xpEarned });
    },
    [game.id, recordCompletion, soundVol]
  );

  return (
    <div
      ref={containerRef}
      className="mx-auto max-w-6xl px-3 py-4 sm:px-6 sm:py-6 space-y-4 bg-[#07090F]"
    >
      {/* Top HUD */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-[#0E131F] px-4 py-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-base sm:text-lg font-bold text-white">{game.title}</h1>
          <Badge variant="primary">
            {mode === "VS_AI"
              ? "VS AI"
              : mode === "LOCAL_MULTIPLAYER"
              ? "Local 2P"
              : "Solo"}
          </Badge>
          {mode === "VS_AI" && (
            <Badge variant="secondary" className="gap-1">
              <Bot className="h-3 w-3" />
              AI / BOT ({difficulty.toUpperCase()})
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {mode === "VS_AI" && onChangeDifficulty && (
            <select
              value={difficulty}
              onChange={(e) => onChangeDifficulty(e.target.value as BotDifficulty)}
              aria-label="Bot difficulty"
              className="h-9 rounded-xl border border-slate-800 bg-[#151C2C] px-2.5 text-xs text-slate-200"
            >
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
              <option value="expert">Expert</option>
            </select>
          )}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setPaused((p) => !p)}
            title={paused ? "Resume" : "Pause"}
            aria-label="Pause game"
          >
            {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleRestart}
            title="Restart"
            aria-label="Restart game"
          >
            <RotateCcw className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleSound}
            title="Toggle sound"
            aria-label="Toggle sound"
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setSettingsOpen(true)}
            title="Settings"
            aria-label="Game settings"
          >
            <Settings className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleFullscreen}
            title="Fullscreen"
            aria-label="Toggle fullscreen"
          >
            {isFullscreen ? (
              <Minimize2 className="h-4 w-4" />
            ) : (
              <Maximize2 className="h-4 w-4" />
            )}
          </Button>
          <Button variant="danger" size="sm" onClick={onExit}>
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Exit</span>
          </Button>
        </div>
      </div>

      {/* Canvas Container */}
      <div className="relative rounded-2xl border border-slate-800 bg-[#0B0F1A] p-3 sm:p-6 min-h-[480px] flex flex-col items-center justify-center">
        {children({
          paused: paused || settingsOpen || Boolean(gameOver),
          difficulty,
          restartKey,
          soundVol,
          graphicsQuality: settings.graphicsQuality,
          reportGameOver,
        })}

        {/* Pause Overlay */}
        {paused && !gameOver && (
          <div className="absolute inset-0 z-20 flex items-center justify-center rounded-2xl bg-black/75 backdrop-blur-sm p-4">
            <div className="w-full max-w-xs rounded-2xl border border-slate-700 bg-[#0E131F] p-6 text-center space-y-4 shadow-2xl">
              <h2 className="text-xl font-bold text-white">Game Paused</h2>
              <div className="space-y-2.5">
                <Button variant="primary" className="w-full" onClick={() => setPaused(false)}>
                  <Play className="h-4 w-4" />
                  Resume
                </Button>
                <Button variant="secondary" className="w-full" onClick={handleRestart}>
                  <RotateCcw className="h-4 w-4" />
                  Restart
                </Button>
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => setSettingsOpen(true)}
                >
                  <Settings className="h-4 w-4" />
                  Settings
                </Button>
                <Button variant="ghost" className="w-full text-rose-400" onClick={onExit}>
                  Exit to Mode Select
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Game Over Overlay */}
        {gameOver && (
          <div className="absolute inset-0 z-20 flex items-center justify-center rounded-2xl bg-black/80 backdrop-blur-sm p-4">
            <div className="w-full max-w-sm rounded-2xl border border-blue-500/40 bg-[#0E131F] p-6 text-center space-y-4 shadow-2xl">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-400">
                <Trophy className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">
                  {gameOver.won ? "Victory!" : "Game Over"}
                </h2>
                <p className="text-sm text-slate-300 mt-1">{gameOver.summary}</p>
              </div>
              <div className="flex items-center justify-center gap-3">
                <Badge variant="primary" className="px-3 py-1">
                  Score: {gameOver.score}
                </Badge>
                <Badge variant="success" className="px-3 py-1">
                  <Sparkles className="h-3 w-3" />+{gameOver.xpEarned} XP
                </Badge>
              </div>
              <div className="flex gap-2.5 pt-2">
                <Button variant="primary" className="flex-1" onClick={handleRestart}>
                  <RotateCcw className="h-4 w-4" />
                  Play Again
                </Button>
                <Button variant="secondary" className="flex-1" onClick={onExit}>
                  Switch Mode
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}
