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
    graphicsQuality: "low" | "medium" | "high" | "ultra";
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
      className="mx-auto max-w-6xl px-3 py-4 sm:px-6 sm:py-6 space-y-4 bg-white"
    >
      {/* Minimal Top HUD */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E7E5E4] bg-[#FAFAF9] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-sm sm:text-base font-semibold text-[#171717]">{game.title}</h1>
          <Badge>
            {mode === "VS_AI"
              ? "Against AI"
              : mode === "LOCAL_MULTIPLAYER"
              ? "Local 2P"
              : "Solo"}
          </Badge>
          {mode === "VS_AI" && (
            <Badge className="gap-1">
              <Bot className="h-3 w-3" />
              AI ({difficulty})
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {mode === "VS_AI" && onChangeDifficulty && (
            <select
              value={difficulty}
              onChange={(e) => onChangeDifficulty(e.target.value as BotDifficulty)}
              aria-label="Bot difficulty"
              className="h-8 rounded-lg border border-[#E7E5E4] bg-white px-2.5 text-xs text-[#171717]"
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
          <Button variant="outline" size="sm" onClick={onExit}>
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Exit</span>
          </Button>
        </div>
      </div>

      {/* Immersive Canvas Container */}
      <div className="relative rounded-2xl border border-[#E7E5E4] bg-[#F7F7F5] p-3 sm:p-5 min-h-[480px] flex flex-col items-center justify-center">
        {children({
          paused: paused || settingsOpen || Boolean(gameOver),
          difficulty,
          restartKey,
          soundVol,
          graphicsQuality: settings.graphicsQuality,
          reportGameOver,
        })}

        {paused && !gameOver && (
          <div className="absolute inset-0 z-20 flex items-center justify-center rounded-2xl bg-white/80 backdrop-blur-sm p-4">
            <div className="w-full max-w-xs rounded-2xl border border-[#E7E5E4] bg-white p-6 text-center space-y-4 shadow-lg">
              <h2 className="text-lg font-semibold text-[#171717]">Paused</h2>
              <div className="space-y-2">
                <Button variant="primary" className="w-full" onClick={() => setPaused(false)}>
                  <Play className="h-4 w-4" />
                  Resume
                </Button>
                <Button variant="secondary" className="w-full" onClick={handleRestart}>
                  <RotateCcw className="h-4 w-4" />
                  Restart
                </Button>
                <Button variant="outline" className="w-full" onClick={() => setSettingsOpen(true)}>
                  <Settings className="h-4 w-4" />
                  Settings
                </Button>
                <Button variant="ghost" className="w-full text-rose-600" onClick={onExit}>
                  Exit Game
                </Button>
              </div>
            </div>
          </div>
        )}

        {gameOver && (
          <div className="absolute inset-0 z-20 flex items-center justify-center rounded-2xl bg-white/85 backdrop-blur-sm p-4">
            <div className="w-full max-w-sm rounded-2xl border border-[#E7E5E4] bg-white p-6 text-center space-y-4 shadow-lg">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[#F7F7F5] border border-[#E7E5E4] text-[#171717]">
                <Trophy className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-[#171717]">
                  {gameOver.won ? "Completed" : "Game Over"}
                </h2>
                <p className="text-sm text-[#737373] mt-1">{gameOver.summary}</p>
              </div>
              <div className="flex items-center justify-center gap-2">
                <Badge>Score: {gameOver.score}</Badge>
                <Badge variant="success">+{gameOver.xpEarned} XP</Badge>
              </div>
              <div className="flex gap-2.5 pt-2">
                <Button variant="primary" className="flex-1" onClick={handleRestart}>
                  Play Again
                </Button>
                <Button variant="outline" className="flex-1" onClick={onExit}>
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
