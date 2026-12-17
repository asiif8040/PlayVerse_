"use client";

import * as React from "react";
import type { Room } from "@colyseus/sdk";
import { CONNECT_FOUR_COLS, CONNECT_FOUR_ROWS } from "@playverse/game-core";
import type { SyncedRoomSnapshot } from "@/components/play/GameShell";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface Props {
  room: Room;
  snapshot: SyncedRoomSnapshot;
  mySessionId: string;
}

export default function ConnectFourGame({ room, snapshot, mySessionId }: Props) {
  const s = snapshot.rawState;
  const board = Array.from(
    (s.board as Iterable<number>) ?? Array(CONNECT_FOUR_ROWS * CONNECT_FOUR_COLS).fill(0)
  );
  const winningCells = new Set(Array.from((s.winningCells as Iterable<number>) ?? []));
  const player1Id = String(s.player1SessionId ?? "");
  const myDisc = mySessionId === player1Id ? 1 : 2;
  const isMyTurn =
    snapshot.phase === "playing" && snapshot.currentTurnSessionId === mySessionId;
  const [hoverCol, setHoverCol] = React.useState<number | null>(null);

  const dropInCol = React.useCallback(
    (col: number) => {
      if (!isMyTurn) return;
      room.send("move", { col });
    },
    [isMyTurn, room]
  );

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const n = Number(e.key);
      if (n >= 1 && n <= 7) {
        dropInCol(n - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dropInCol]);

  return (
    <div className="flex flex-col items-center gap-5 w-full">
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Badge variant={myDisc === 1 ? "danger" : "warning"}>
          You are {myDisc === 1 ? "Crimson" : "Gold"}
        </Badge>
        {snapshot.phase === "playing" && (
          <Badge variant={isMyTurn ? "success" : "default"}>
            {isMyTurn ? "Your Turn — Pick a Column" : "Opponent's Turn"}
          </Badge>
        )}
      </div>

      <div className="rounded-3xl border border-slate-700/80 bg-[#141E33] p-3 sm:p-4 shadow-2xl">
        <div className="grid grid-cols-7 gap-2 sm:gap-2.5">
          {board.map((cell, idx) => {
            const col = idx % CONNECT_FOUR_COLS;
            const isWin = winningCells.has(idx);
            const isColHovered = hoverCol === col && isMyTurn;
            return (
              <button
                key={idx}
                onClick={() => dropInCol(col)}
                onMouseEnter={() => setHoverCol(col)}
                onMouseLeave={() => setHoverCol(null)}
                disabled={!isMyTurn}
                aria-label={`Column ${col + 1}`}
                className={cn(
                  "h-10 w-10 sm:h-12 sm:w-12 rounded-full border-2 transition-all duration-150",
                  isMyTurn ? "cursor-pointer" : "cursor-default",
                  cell === 0 && "bg-[#070B14] border-slate-800",
                  cell === 0 && isColHovered && "border-blue-400/50 bg-[#0D1629]",
                  cell === 1 && "bg-rose-500 border-rose-300/70 shadow-lg shadow-rose-500/30",
                  cell === 2 && "bg-amber-400 border-amber-200/70 shadow-lg shadow-amber-400/30",
                  isWin && "ring-4 ring-emerald-400 scale-105"
                )}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
