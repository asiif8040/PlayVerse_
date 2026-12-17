"use client";

import * as React from "react";
import type { Room } from "@colyseus/sdk";
import type {
  GameConfig,
  RoomChatMessage,
  RoomPlayerInfo,
} from "@playverse/shared-types";
import {
  Copy,
  Check,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  LogOut,
  Crown,
  Send,
  Trophy,
  RotateCcw,
  Wifi,
  WifiOff,
  Users,
  MessageSquare,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useUiStore } from "@/stores/useUiStore";
import { getColyseusClient } from "@/lib/colyseus/client";

export interface SyncedRoomSnapshot {
  phase: "waiting" | "playing" | "finished";
  roomCode: string;
  mode: string;
  hostSessionId: string;
  currentTurnSessionId: string;
  winnerSessionId: string;
  winReason: string;
  turnTimeRemaining: number;
  players: RoomPlayerInfo[];
  chat: RoomChatMessage[];
  rawState: Record<string, unknown>;
}

interface GameShellProps {
  game: GameConfig;
  room: Room;
  onExit: () => void;
  children: (ctx: {
    room: Room;
    snapshot: SyncedRoomSnapshot;
    mySessionId: string;
  }) => React.ReactNode;
}

function extractSnapshot(room: Room): SyncedRoomSnapshot {
  const s = (room.state ?? {}) as Record<string, unknown>;
  const playersMap = s.players as
    | { entries?: () => Iterable<[string, Record<string, unknown>]> }
    | Map<string, Record<string, unknown>>
    | undefined;

  const players: RoomPlayerInfo[] = [];
  if (playersMap && typeof playersMap.entries === "function") {
    for (const [, p] of playersMap.entries()) {
      players.push({
        sessionId: String(p.sessionId ?? ""),
        userId: String(p.userId ?? ""),
        username: String(p.username ?? "Player"),
        avatarUrl: p.avatarUrl ? String(p.avatarUrl) : undefined,
        isGuest: Boolean(p.isGuest),
        isHost: Boolean(p.isHost),
        isReady: Boolean(p.isReady),
        connected: Boolean(p.connected),
        score: Number(p.score ?? 0),
        slot: Number(p.slot ?? 0),
      });
    }
  }
  players.sort((a, b) => a.slot - b.slot);

  const chatArr = s.chat as Iterable<Record<string, unknown>> | undefined;
  const chat: RoomChatMessage[] = [];
  if (chatArr && typeof chatArr[Symbol.iterator] === "function") {
    for (const m of chatArr) {
      chat.push({
        id: String(m.id ?? Math.random()),
        senderId: String(m.senderId ?? ""),
        senderName: String(m.senderName ?? ""),
        text: String(m.text ?? ""),
        timestamp: Number(m.timestamp ?? 0),
        isSystem: Boolean(m.isSystem),
      });
    }
  }

  return {
    phase: (s.phase as SyncedRoomSnapshot["phase"]) ?? "waiting",
    roomCode: String(s.roomCode ?? ""),
    mode: String(s.mode ?? "standard"),
    hostSessionId: String(s.hostSessionId ?? ""),
    currentTurnSessionId: String(s.currentTurnSessionId ?? ""),
    winnerSessionId: String(s.winnerSessionId ?? ""),
    winReason: String(s.winReason ?? ""),
    turnTimeRemaining: Number(s.turnTimeRemaining ?? 0),
    players,
    chat,
    rawState: s,
  };
}

export function GameShell({ game, room: initialRoom, onExit, children }: GameShellProps) {
  const [room, setRoom] = React.useState<Room>(initialRoom);
  const [snapshot, setSnapshot] = React.useState<SyncedRoomSnapshot>(() =>
    extractSnapshot(initialRoom)
  );
  const [connStatus, setConnStatus] = React.useState<
    "connected" | "reconnecting" | "disconnected"
  >("connected");
  const [copied, setCopied] = React.useState(false);
  const [isFullscreen, setIsFullscreen] = React.useState(false);
  const [chatInput, setChatInput] = React.useState("");
  const [rematchRequested, setRematchRequested] = React.useState(false);

  const containerRef = React.useRef<HTMLDivElement>(null);
  const chatEndRef = React.useRef<HTMLDivElement>(null);
  const { soundEnabled, toggleSound, pushToast } = useUiStore();

  React.useEffect(() => {
    setRoom(initialRoom);
  }, [initialRoom]);

  React.useEffect(() => {
    const update = () => {
      setSnapshot(extractSnapshot(room));
    };

    update();
    room.onStateChange(update);

    const handleLeave = async (code: number) => {
      if (code === 4000) {
        setConnStatus("disconnected");
        return;
      }
      setConnStatus("reconnecting");
      try {
        const client = getColyseusClient();
        const reconnected = await client.reconnect(room.reconnectionToken);
        setRoom(reconnected);
        setConnStatus("connected");
        pushToast({ title: "Reconnected to room", variant: "success" });
      } catch {
        setConnStatus("disconnected");
      }
    };

    room.onLeave(handleLeave);

    return () => {
      room.onStateChange.remove(update);
      room.onLeave.remove(handleLeave);
    };
  }, [room, pushToast]);

  React.useEffect(() => {
    if (snapshot.phase === "playing") {
      setRematchRequested(false);
    }
  }, [snapshot.phase]);

  React.useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [snapshot.chat.length]);

  const handleCopyInvite = () => {
    const url = `${window.location.origin}/play/${game.slug}?code=${snapshot.roomCode}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    pushToast({
      title: "Invite link copied",
      description: `Room Code: ${snapshot.roomCode}`,
      variant: "success",
    });
    setTimeout(() => setCopied(false), 2000);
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

  const handleExit = async () => {
    try {
      await room.leave(true);
    } catch {
      // ignore
    }
    onExit();
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    const text = chatInput.trim();
    if (!text) return;
    room.send("chat", { text });
    setChatInput("");
  };

  const myPlayer = snapshot.players.find((p) => p.sessionId === room.sessionId);
  const isHost = snapshot.hostSessionId === room.sessionId;
  const canStart = snapshot.players.length >= game.minPlayers;

  return (
    <div
      ref={containerRef}
      className="mx-auto max-w-7xl px-3 py-4 sm:px-6 sm:py-6 space-y-4 bg-[#07090F]"
    >
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-[#0E131F] px-4 py-3">
        <div className="flex items-center gap-3">
          <h1 className="text-base sm:text-lg font-bold text-white">{game.title}</h1>
          {snapshot.roomCode && (
            <button
              onClick={handleCopyInvite}
              className="flex items-center gap-1.5 rounded-xl border border-blue-500/30 bg-blue-500/10 px-3 py-1 text-xs font-mono font-semibold text-blue-300 hover:bg-blue-500/20 transition-colors cursor-pointer"
              title="Copy invite link"
            >
              <span>ROOM: {snapshot.roomCode}</span>
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            </button>
          )}
          <Badge
            variant={
              connStatus === "connected"
                ? "success"
                : connStatus === "reconnecting"
                ? "warning"
                : "danger"
            }
          >
            {connStatus === "connected" ? (
              <Wifi className="h-3 w-3" />
            ) : (
              <WifiOff className="h-3 w-3" />
            )}
            {connStatus}
          </Badge>
        </div>

        <div className="flex items-center gap-2">
          {snapshot.turnTimeRemaining > 0 && snapshot.phase === "playing" && (
            <Badge variant="warning" className="font-mono text-xs px-3 py-1">
              {snapshot.turnTimeRemaining}s
            </Badge>
          )}
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleSound}
            title={soundEnabled ? "Mute sound" : "Enable sound"}
            aria-label="Toggle sound"
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleFullscreen}
            title="Toggle fullscreen"
            aria-label="Toggle fullscreen"
          >
            {isFullscreen ? (
              <Minimize2 className="h-4 w-4" />
            ) : (
              <Maximize2 className="h-4 w-4" />
            )}
          </Button>
          <Button variant="danger" size="sm" onClick={handleExit}>
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Exit</span>
          </Button>
        </div>
      </div>

      {/* Main Arena + Sidebar */}
      <div className="grid gap-4 lg:grid-cols-12 items-start">
        {/* Game Canvas Area */}
        <div className="lg:col-span-8 xl:col-span-9 relative rounded-2xl border border-slate-800 bg-[#0B0F1A] p-4 sm:p-6 min-h-[460px] flex flex-col items-center justify-center">
          {snapshot.phase === "waiting" ? (
            <div className="w-full max-w-md text-center space-y-6 py-8">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-500/15 text-blue-400 border border-blue-500/30">
                <Users className="h-7 w-7" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">Waiting for Players</h2>
                <p className="text-sm text-slate-400 mt-1">
                  {snapshot.players.length} / {game.maxPlayers} players in room{" "}
                  <span className="font-mono text-blue-300">{snapshot.roomCode}</span>
                </p>
              </div>

              <div className="space-y-2 text-left">
                {snapshot.players.map((p) => (
                  <div
                    key={p.sessionId}
                    className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#121827] px-4 py-2.5"
                  >
                    <div className="flex items-center gap-2.5">
                      {p.isHost && <Crown className="h-4 w-4 text-amber-400" />}
                      <span className="text-sm font-medium text-white">
                        {p.username}
                        {p.sessionId === room.sessionId && (
                          <span className="ml-1.5 text-xs text-slate-400">(You)</span>
                        )}
                      </span>
                    </div>
                    <Badge variant={p.isReady ? "success" : "default"}>
                      {p.isReady ? "Ready" : "Not Ready"}
                    </Badge>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <Button variant="outline" onClick={handleCopyInvite}>
                  <Copy className="h-4 w-4" />
                  Copy Invite Link
                </Button>
                {!isHost && (
                  <Button
                    variant={myPlayer?.isReady ? "secondary" : "primary"}
                    onClick={() => room.send("toggle_ready")}
                  >
                    {myPlayer?.isReady ? "Unready" : "Ready Up"}
                  </Button>
                )}
                {isHost && (
                  <Button
                    variant="primary"
                    disabled={!canStart}
                    onClick={() => room.send("start_game")}
                  >
                    {canStart
                      ? "Start Match"
                      : `Need ${game.minPlayers - snapshot.players.length} more player(s)`}
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <>
              {children({ room, snapshot, mySessionId: room.sessionId })}

              {/* Match Result Overlay */}
              {snapshot.phase === "finished" && (
                <div className="mt-6 w-full max-w-md rounded-2xl border border-blue-500/40 bg-[#0E131F]/95 p-5 text-center space-y-4 shadow-2xl">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-400">
                    <Trophy className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white">
                      {snapshot.winnerSessionId === "draw"
                        ? "Match Drawn"
                        : snapshot.winnerSessionId === room.sessionId
                        ? "Victory!"
                        : "Match Complete"}
                    </h3>
                    <p className="text-sm text-slate-300 mt-1">{snapshot.winReason}</p>
                  </div>
                  <div className="flex items-center justify-center gap-3">
                    <Button
                      variant="primary"
                      disabled={rematchRequested}
                      onClick={() => {
                        setRematchRequested(true);
                        room.send("rematch");
                      }}
                    >
                      <RotateCcw className="h-4 w-4" />
                      {rematchRequested ? "Waiting for opponent..." : "Rematch"}
                    </Button>
                    <Button variant="secondary" onClick={handleExit}>
                      Return to Lobby
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Right Sidebar: Players & In-Game Chat */}
        <div className="lg:col-span-4 xl:col-span-3 space-y-4">
          {/* Player List */}
          <div className="rounded-2xl border border-slate-800 bg-[#0E131F] p-4 space-y-3">
            <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <Users className="h-3.5 w-3.5" />
              Players ({snapshot.players.length}/{game.maxPlayers})
            </h3>
            <div className="space-y-2">
              {snapshot.players.map((p) => {
                const isTurn =
                  snapshot.phase === "playing" &&
                  snapshot.currentTurnSessionId === p.sessionId;
                return (
                  <div
                    key={p.sessionId}
                    className={`flex items-center justify-between rounded-xl px-3 py-2 border ${
                      isTurn
                        ? "border-blue-500/60 bg-blue-500/10"
                        : "border-slate-800/80 bg-[#151C2C]/60"
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`h-2 w-2 rounded-full shrink-0 ${
                          p.connected ? "bg-emerald-400" : "bg-amber-400 animate-pulse"
                        }`}
                      />
                      <span className="truncate text-sm font-medium text-white">
                        {p.username}
                      </span>
                      {p.isHost && <Crown className="h-3.5 w-3.5 text-amber-400 shrink-0" />}
                    </div>
                    <span className="text-xs font-mono text-slate-300">{p.score} pts</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Chat */}
          <div className="flex h-80 flex-col rounded-2xl border border-slate-800 bg-[#0E131F] p-4">
            <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
              <MessageSquare className="h-3.5 w-3.5" />
              Room Chat
            </h3>
            <div className="flex-1 overflow-y-auto space-y-2 pr-1 text-xs">
              {snapshot.chat.map((m) => (
                <div key={m.id} className={m.isSystem ? "text-slate-500 italic" : "text-slate-200"}>
                  {!m.isSystem && (
                    <span className="font-semibold text-blue-400 mr-1.5">
                      {m.senderName}:
                    </span>
                  )}
                  <span>{m.text}</span>
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>
            <form onSubmit={handleSendChat} className="mt-3 flex gap-2">
              <Input
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Type a message..."
                className="h-9 text-xs"
              />
              <Button type="submit" size="icon" variant="secondary" className="h-9 w-9 shrink-0">
                <Send className="h-3.5 w-3.5" />
              </Button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
