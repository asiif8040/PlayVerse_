"use client";

import * as React from "react";
import { Zap, Lock, Hash, AlertCircle, Loader2, Users } from "lucide-react";
import type { GameConfig } from "@playverse/shared-types";
import type { Room } from "@colyseus/sdk";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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
      setError(
        err instanceof Error
          ? err.message
          : "Could not connect to multiplayer server."
      );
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
      setError(
        err instanceof Error
          ? err.message
          : "Could not create private room."
      );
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
      setError(
        err instanceof Error ? err.message : "Failed to join room by code."
      );
    } finally {
      setLoadingAction(null);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-[#0E131F] p-5">
        <div className="flex items-center gap-4">
          <img
            src={game.thumbnailUrl}
            alt={game.title}
            className="h-16 w-28 rounded-xl object-cover border border-slate-800"
          />
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-white">{game.title}</h1>
              <Badge variant="primary">{game.category}</Badge>
            </div>
            <p className="text-xs text-slate-400 mt-1 flex items-center gap-2">
              <Users className="h-3.5 w-3.5" />
              {game.minPlayers === game.maxPlayers
                ? `${game.minPlayers} Players`
                : `${game.minPlayers}-${game.maxPlayers} Players`}
              <span>•</span>
              <span>Playing as {displayName}</span>
            </p>
          </div>
        </div>

        {/* Mode selector */}
        {game.modes.length > 1 && (
          <div className="flex flex-wrap gap-2">
            {game.modes.map((m) => (
              <button
                key={m.id}
                onClick={() => setSelectedMode(m.id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-medium border transition-colors cursor-pointer ${
                  selectedMode === m.id
                    ? "border-blue-500 bg-blue-500/20 text-blue-200"
                    : "border-slate-800 bg-[#151C2C] text-slate-400 hover:text-white"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-medium">Connection Error</p>
            <p className="text-xs text-rose-300/90 mt-0.5">{error}</p>
          </div>
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-3">
        {/* Quick Play */}
        <Card className={initialAction !== "private" && !initialRoomCode ? "border-blue-500/40" : ""}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-blue-400" />
              Quick Play
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-xs text-slate-400 leading-relaxed">
              Automatically match with online players in a public room for{" "}
              <span className="text-slate-200 font-medium">{game.title}</span>.
            </p>
            <Button
              size="lg"
              variant="primary"
              className="w-full"
              onClick={handleQuickPlay}
              disabled={loadingAction !== null}
            >
              {loadingAction === "quick" ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Finding Match...
                </>
              ) : (
                "Find Public Match"
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Create Private Room */}
        <Card className={initialAction === "private" ? "border-violet-500/40" : ""}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lock className="h-5 w-5 text-violet-400" />
              Create Private Room
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreatePrivate} className="space-y-3">
              <p className="text-xs text-slate-400">
                Get a 6-character room code to invite friends.
              </p>
              <Input
                type="password"
                value={privatePassword}
                onChange={(e) => setPrivatePassword(e.target.value)}
                placeholder="Optional room password"
              />
              <Button
                type="submit"
                variant="secondary"
                className="w-full"
                disabled={loadingAction !== null}
              >
                {loadingAction === "private" ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Creating...
                  </>
                ) : (
                  "Create Private Room"
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Join by Code */}
        <Card className={initialRoomCode ? "border-cyan-500/40" : ""}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Hash className="h-5 w-5 text-cyan-400" />
              Join with Room Code
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleJoinByCode} className="space-y-3">
              <Input
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="e.g. A7K9M2"
                maxLength={8}
                required
                className="font-mono uppercase tracking-widest"
              />
              <Input
                type="password"
                value={joinPassword}
                onChange={(e) => setJoinPassword(e.target.value)}
                placeholder="Room password (if required)"
              />
              <Button
                type="submit"
                variant="outline"
                className="w-full"
                disabled={loadingAction !== null}
              >
                {loadingAction === "join" ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Joining...
                  </>
                ) : (
                  "Join Room"
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
