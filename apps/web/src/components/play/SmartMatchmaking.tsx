"use client";

import * as React from "react";
import type { Room } from "@colyseus/sdk";
import type { GameConfig } from "@playverse/shared-types";
import { Bot, Globe, Loader2, RefreshCw, X, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuthStore } from "@/stores/useAuthStore";
import { useProgressionStore } from "@/stores/useProgressionStore";
import { joinPublicMatch } from "@/lib/colyseus/client";

interface SmartMatchmakingProps {
  game: GameConfig;
  modeId: string;
  onMatched: (room: Room) => void;
  onFallbackToBot: () => void;
  onCancel: () => void;
}

const FALLBACK_WAIT_SECONDS = 10;

export function SmartMatchmaking({
  game,
  modeId,
  onMatched,
  onFallbackToBot,
  onCancel,
}: SmartMatchmakingProps) {
  const { profile, guestName, accessToken } = useAuthStore();
  const { settings } = useProgressionStore();
  const displayName = profile?.username || guestName;

  const [elapsed, setElapsed] = React.useState(0);
  const [showFallbackPrompt, setShowFallbackPrompt] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const roomRef = React.useRef<Room | null>(null);

  React.useEffect(() => {
    let active = true;

    async function connect() {
      try {
        const room = await joinPublicMatch(game.roomType, {
          accessToken,
          username: displayName,
          mode: modeId,
        });
        if (!active) {
          await room.leave(true);
          return;
        }
        roomRef.current = room;

        const checkPlayers = () => {
          const players = (room.state as { players?: { size?: number } })?.players;
          const count = players?.size ?? 1;
          if (count >= Math.max(2, game.minPlayers)) {
            onMatched(room);
          }
        };

        checkPlayers();
        room.onStateChange(checkPlayers);
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Could not reach multiplayer matchmaking server."
          );
        }
      }
    }

    connect();

    const timer = setInterval(() => {
      setElapsed((prev) => {
        const next = prev + 1;
        if (next >= FALLBACK_WAIT_SECONDS && !showFallbackPrompt) {
          if (game.supportsAI && settings.autoBotFallback) {
            // Consent-based auto fallback enabled in settings
            void roomRef.current?.leave(true);
            onFallbackToBot();
          } else {
            setShowFallbackPrompt(true);
          }
        }
        return next;
      });
    }, 1000);

    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [
    accessToken,
    displayName,
    game.minPlayers,
    game.roomType,
    game.supportsAI,
    modeId,
    onFallbackToBot,
    onMatched,
    settings.autoBotFallback,
    showFallbackPrompt,
  ]);

  const handleCancel = async () => {
    try {
      await roomRef.current?.leave(true);
    } catch {
      // ignore
    }
    onCancel();
  };

  const handlePlayBot = async () => {
    try {
      await roomRef.current?.leave(true);
    } catch {
      // ignore
    }
    onFallbackToBot();
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-16">
      <div className="rounded-3xl border border-slate-800 bg-[#0E131F] p-8 text-center space-y-6 shadow-2xl">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-500/15 text-blue-400 border border-blue-500/30">
          {error ? (
            <AlertCircle className="h-8 w-8 text-rose-400" />
          ) : (
            <Globe className="h-8 w-8 animate-pulse" />
          )}
        </div>

        <div>
          <Badge variant="primary" className="mb-2">
            {game.title} • Online Matchmaking
          </Badge>
          <h2 className="text-xl font-bold text-white">
            {error
              ? "Matchmaking Server Offline"
              : showFallbackPrompt
              ? "No players available right now"
              : "Searching for online opponents..."}
          </h2>
          <p className="mt-1.5 text-sm text-slate-400">
            {error
              ? error
              : showFallbackPrompt
              ? "Would you like to play against an AI bot instead, or keep searching?"
              : `Elapsed time: ${elapsed}s • Playing as ${displayName}`}
          </p>
        </div>

        {!error && !showFallbackPrompt && (
          <div className="flex items-center justify-center gap-2 text-xs text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin text-blue-400" />
            <span>Scanning compatible public rooms...</span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
          {game.supportsAI && (showFallbackPrompt || error) && (
            <Button variant="primary" className="flex-1" onClick={handlePlayBot}>
              <Bot className="h-4 w-4" />
              Play Against Bot
            </Button>
          )}
          {!error && showFallbackPrompt && (
            <Button
              variant="secondary"
              className="flex-1"
              onClick={() => {
                setElapsed(0);
                setShowFallbackPrompt(false);
              }}
            >
              <RefreshCw className="h-4 w-4" />
              Keep Searching
            </Button>
          )}
          <Button variant="ghost" className="flex-1" onClick={handleCancel}>
            <X className="h-4 w-4" />
            Cancel
          </Button>
        </div>
      </div>
    </div>
  );
}
