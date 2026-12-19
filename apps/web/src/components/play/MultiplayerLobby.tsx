"use client";

import * as React from "react";
import { Zap, Lock, Hash, AlertCircle, Loader2 } from "lucide-react";
import type { GameConfig } from "@playverse/shared-types";
import type { Room } from "@colyseus/sdk";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuthStore } from "@/stores/useAuthStore";
import {
  createPrivateMatch,
  joinByRoomCode,
  joinPublicMatch,
} from "@/lib/colyseus/client";

interface MultiplayerLobbyProps {
  game: GameConfig;
  initialRoomCode?: string;
  initialAction?: string;
  onJoined: (room: Room) => void;
}

export function MultiplayerLobby({
  game,
  initialRoomCode = "",
  initialAction,
  onJoined,
}: MultiplayerLobbyProps) {
  const { profile, guestName, accessToken } = useAuthStore();
  const displayName = profile?.username || guestName;

  const [selectedMode, setSelectedMode] = React.useState(game.modes[0]?.id ?? "standard");
  const [privatePassword, setPrivatePassword] = React.useState("");
  const [joinCode, setJoinCode] = React.useState(initialRoomCode);
  const [joinPassword, setJoinPassword] = React.useState("");
  const [loadingAction, setLoadingAction] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const handleQuickPlay = async () => {
    setLoadingAction("quick");
    setError(null);
    try {
      const room = await joinPublicMatch(game.roomType, {
        accessToken,
        username: displayName,
        mode: selectedMode,
      });
      onJoined(room);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not connect to multiplayer server.");
    } finally {
      setLoadingAction(null);
    }
  };

  const handleCreatePrivate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoadingAction("private");
    setError(null);
    try {
      const room = await createPrivateMatch(game.roomType, {
        accessToken,
        username: displayName,
        mode: selectedMode,
        password: privatePassword,
      });
      onJoined(room);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create private room.");
    } finally {
      setLoadingAction(null);
    }
  };

  const handleJoinByCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoadingAction("join");
    setError(null);
    try {
      const room = await joinByRoomCode(joinCode, {
        accessToken,
        username: displayName,
        password: joinPassword,
      });
      onJoined(room);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to join room by code.");
    } finally {
      setLoadingAction(null);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-[#E7E5E4] bg-[#FAFAF9] p-5">
        <div className="flex items-center gap-4">
          <img
            src={game.thumbnailUrl}
            alt={game.title}
            className="h-14 w-24 rounded-xl object-cover border border-[#E7E5E4]"
          />
          <div>
            <h1 className="text-lg font-semibold text-[#171717]">{game.title} — Lobby</h1>
            <p className="text-xs text-[#737373] mt-0.5">
              Playing as {displayName}
            </p>
          </div>
        </div>

        {game.modes.length > 1 && (
          <div className="flex flex-wrap gap-1.5">
            {game.modes.map((m) => (
              <button
                key={m.id}
                onClick={() => setSelectedMode(m.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium border cursor-pointer ${
                  selectedMode === m.id
                    ? "border-[#171717] bg-[#171717] text-white"
                    : "border-[#E7E5E4] bg-white text-[#737373] hover:text-[#171717]"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid gap-5 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <Zap className="h-4 w-4 text-[#171717]" />
              Quick Play
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-xs text-[#737373]">
              Match automatically with online players in a public room.
            </p>
            <Button
              variant="primary"
              className="w-full"
              onClick={handleQuickPlay}
              disabled={loadingAction !== null}
            >
              {loadingAction === "quick" ? (
                <><Loader2 className="h-4 w-4 animate-spin" />Finding Match...</>
              ) : (
                "Find Public Match"
              )}
            </Button>
          </CardContent>
        </Card>

        <Card className={initialAction === "private" ? "border-[#171717]" : ""}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <Lock className="h-4 w-4 text-[#171717]" />
              Create Private Room
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreatePrivate} className="space-y-3">
              <Input
                type="password"
                value={privatePassword}
                onChange={(e) => setPrivatePassword(e.target.value)}
                placeholder="Optional password"
              />
              <Button
                type="submit"
                variant="secondary"
                className="w-full"
                disabled={loadingAction !== null}
              >
                {loadingAction === "private" ? "Creating..." : "Create Room"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className={initialRoomCode ? "border-[#171717]" : ""}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <Hash className="h-4 w-4 text-[#171717]" />
              Join with Room Code
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleJoinByCode} className="space-y-3">
              <Input
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="Room code (e.g. A7K9M2)"
                maxLength={8}
                required
                className="font-mono uppercase tracking-widest"
              />
              <Input
                type="password"
                value={joinPassword}
                onChange={(e) => setJoinPassword(e.target.value)}
                placeholder="Password (if required)"
              />
              <Button
                type="submit"
                variant="outline"
                className="w-full"
                disabled={loadingAction !== null}
              >
                {loadingAction === "join" ? "Joining..." : "Join Room"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
