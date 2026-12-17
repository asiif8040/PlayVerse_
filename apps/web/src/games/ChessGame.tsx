"use client";

import * as React from "react";
import type { Room } from "@colyseus/sdk";
import { Chess } from "chess.js";
import type { SyncedRoomSnapshot } from "@/components/play/GameShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Flag } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  room: Room;
  snapshot: SyncedRoomSnapshot;
  mySessionId: string;
}

const PIECE_UNICODE: Record<string, string> = {
  wp: "♙",
  wn: "♘",
  wb: "♗",
  wr: "♖",
  wq: "♕",
  wk: "♔",
  bp: "♟",
  bn: "♞",
  bb: "♝",
  br: "♜",
  bq: "♛",
  bk: "♚",
};

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default function ChessGame({ room, snapshot, mySessionId }: Props) {
  const s = snapshot.rawState;
  const fen = String(
    s.fen ?? "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"
  );
  const whiteId = String(s.whiteSessionId ?? "");
  const isWhite = mySessionId === whiteId;
  const myColor = isWhite ? "w" : "b";
  const turnColor = String(s.turnColor ?? "w");
  const isCheck = Boolean(s.isCheck);
  const whiteTime = Number(s.whiteTimeSeconds ?? 0);
  const blackTime = Number(s.blackTimeSeconds ?? 0);
  const moveHistory = Array.from((s.moveHistory as Iterable<string>) ?? []);

  const isMyTurn =
    snapshot.phase === "playing" && snapshot.currentTurnSessionId === mySessionId;

  const [selectedSquare, setSelectedSquare] = React.useState<string | null>(null);

  const chess = React.useMemo(() => {
    try {
      return new Chess(fen);
    } catch {
      return new Chess();
    }
  }, [fen]);

  const legalTargets = React.useMemo(() => {
    if (!selectedSquare || !isMyTurn) return new Set<string>();
    try {
      const moves = chess.moves({ square: selectedSquare as never, verbose: true });
      return new Set(moves.map((m) => m.to));
    } catch {
      return new Set<string>();
    }
  }, [chess, selectedSquare, isMyTurn]);

  const board = chess.board();
  const ranks = isWhite ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0];
  const files = isWhite ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0];
  const fileLetters = ["a", "b", "c", "d", "e", "f", "g", "h"];

  const handleSquareClick = (sq: string, pieceColor?: "w" | "b") => {
    if (!isMyTurn) return;

    if (selectedSquare && legalTargets.has(sq)) {
      room.send("move", { from: selectedSquare, to: sq, promotion: "q" });
      setSelectedSquare(null);
      return;
    }

    if (pieceColor === myColor) {
      setSelectedSquare(sq === selectedSquare ? null : sq);
    } else {
      setSelectedSquare(null);
    }
  };

  return (
    <div className="flex flex-col lg:flex-row items-center lg:items-start justify-center gap-6 w-full">
      <div className="flex flex-col items-center gap-3">
        {/* Top bar: Clocks & Turn */}
        <div className="flex w-full items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Badge variant={isWhite ? "primary" : "secondary"}>
              You: {isWhite ? "White" : "Black"}
            </Badge>
            {isCheck && snapshot.phase === "playing" && (
              <Badge variant="danger">Check!</Badge>
            )}
          </div>
          {snapshot.phase === "playing" && (
            <Badge variant={isMyTurn ? "success" : "default"}>
              {isMyTurn ? "Your Move" : `${turnColor === "w" ? "White" : "Black"}'s Move`}
            </Badge>
          )}
        </div>

        {(whiteTime > 0 || blackTime > 0) && (
          <div className="flex w-full justify-between text-xs font-mono">
            <span className="rounded-lg bg-slate-800 px-3 py-1 text-slate-200">
              White: {formatClock(whiteTime)}
            </span>
            <span className="rounded-lg bg-slate-800 px-3 py-1 text-slate-200">
              Black: {formatClock(blackTime)}
            </span>
          </div>
        )}

        {/* 8x8 Board */}
        <div className="grid grid-cols-8 overflow-hidden rounded-2xl border-2 border-slate-700 shadow-2xl">
          {ranks.map((r) =>
            files.map((f) => {
              const sq = `${fileLetters[f]}${8 - r}`;
              const piece = board[r]?.[f];
              const isDark = (r + f) % 2 === 1;
              const isSelected = selectedSquare === sq;
              const isTarget = legalTargets.has(sq);
              const glyph = piece ? PIECE_UNICODE[`${piece.color}${piece.type}`] : "";

              return (
                <button
                  key={sq}
                  onClick={() => handleSquareClick(sq, piece?.color)}
                  aria-label={sq}
                  className={cn(
                    "relative flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center text-2xl sm:text-3xl select-none transition-colors",
                    isDark ? "bg-slate-700" : "bg-slate-300",
                    isSelected && "ring-2 ring-inset ring-blue-400 bg-blue-500/40",
                    isMyTurn && (piece?.color === myColor || isTarget)
                      ? "cursor-pointer"
                      : "cursor-default"
                  )}
                >
                  {glyph && (
                    <span
                      className={
                        piece?.color === "w"
                          ? "text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]"
                          : "text-slate-950 drop-shadow-[0_1px_1px_rgba(255,255,255,0.3)]"
                      }
                    >
                      {glyph}
                    </span>
                  )}
                  {isTarget && !piece && (
                    <span className="absolute h-3 w-3 rounded-full bg-blue-500/70" />
                  )}
                  {isTarget && piece && (
                    <span className="absolute inset-0.5 rounded-full border-2 border-rose-500/80" />
                  )}
                </button>
              );
            })
          )}
        </div>

        {snapshot.phase === "playing" && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => room.send("resign")}
            className="text-rose-400 hover:text-rose-300"
          >
            <Flag className="h-3.5 w-3.5" />
            Resign Match
          </Button>
        )}
      </div>

      {/* Move History */}
      <div className="w-full lg:w-48 rounded-2xl border border-slate-800 bg-[#121827] p-3">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
          Move History
        </h4>
        {moveHistory.length === 0 ? (
          <p className="text-xs text-slate-500">No moves yet.</p>
        ) : (
          <div className="max-h-72 overflow-y-auto grid grid-cols-2 gap-1 text-xs font-mono">
            {moveHistory.map((san, idx) => (
              <div key={idx} className="rounded bg-slate-800/60 px-2 py-1 text-slate-200">
                <span className="text-slate-500 mr-1">
                  {idx % 2 === 0 ? `${Math.floor(idx / 2) + 1}.` : ""}
                </span>
                {san}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
