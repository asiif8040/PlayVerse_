"use client";

import * as React from "react";
import type { Room } from "@colyseus/sdk";
import type { SyncedRoomSnapshot } from "@/components/play/GameShell";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface Props {
  room: Room;
  snapshot: SyncedRoomSnapshot;
  mySessionId: string;
}

export default function TicTacToeGame({ room, snapshot, mySessionId }: Props) {
  const s = snapshot.rawState;
  const board = Array.from((s.board as Iterable<string>) ?? Array(9).fill(""));
  const winningLine = new Set(Array.from((s.winningLine as Iterable<number>) ?? []));
  const xSessionId = String(s.xSessionId ?? "");
  const myMark = mySessionId === xSessionId ? "X" : "O";
  const isMyTurn =
    snapshot.phase === "playing" && snapshot.currentTurnSessionId === mySessionId;

  const handleCellClick = (idx: number) => {
    if (!isMyTurn || board[idx] !== "") return;
    room.send("move", { index: idx });
  };

  return (
    <div className="flex flex-col items-center gap-6 w-full">
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Badge variant="primary">You are {myMark}</Badge>
        {snapshot.phase === "playing" && (
          <Badge variant={isMyTurn ? "success" : "default"}>
            {isMyTurn ? "Your Turn" : "Opponent's Turn"}
          </Badge>
        )}
      </div>

      <div className="grid grid-cols-3 gap-3 w-full max-w-[340px] aspect-square">
        {board.map((cell, idx) => {
          const isWin = winningLine.has(idx);
          return (
            <button
              key={idx}
              onClick={() => handleCellClick(idx)}
              disabled={!isMyTurn || cell !== ""}
              aria-label={`Cell ${idx + 1}${cell ? `: ${cell}` : ""}`}
              className={cn(
                "flex items-center justify-center rounded-2xl border text-5xl font-black transition-all duration-150 select-none",
                isWin
                  ? "border-emerald-400 bg-emerald-500/20 shadow-lg shadow-emerald-500/20"
                  : "border-slate-800 bg-[#121827] hover:border-blue-500/50",
                isMyTurn && cell === "" ? "cursor-pointer hover:bg-[#172033]" : "cursor-default",
                cell === "X" ? "text-sky-400" : cell === "O" ? "text-violet-400" : "text-transparent"
              )}
            >
              {cell || "."}
            </button>
          );
        })}
      </div>
    </div>
  );
}
