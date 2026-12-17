"use client";

import * as React from "react";
import { Chess, type Square } from "chess.js";
import type { BotDifficulty, PlayMode } from "@playverse/shared-types";
import { pickChessBotMove } from "@playverse/game-core";
import { Lightbulb, Undo2, Bot } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { sfx } from "@/lib/audio/sfx";
import { cn } from "@/lib/utils";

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

interface Props {
  mode: PlayMode;
  difficulty: BotDifficulty;
  paused: boolean;
  restartKey: number;
  soundVol: number;
  reportGameOver: (res: { score: number; won: boolean; summary: string }) => void;
}

export default function ChessSoloOrAiGame({
  mode,
  difficulty,
  paused,
  restartKey,
  soundVol,
  reportGameOver,
}: Props) {
  const [fen, setFen] = React.useState(() => new Chess().fen());
  const [selected, setSelected] = React.useState<string | null>(null);
  const [hintMove, setHintMove] = React.useState<{ from: string; to: string } | null>(null);
  const [thinking, setThinking] = React.useState(false);
  const [seconds, setSeconds] = React.useState(0);
  const chessRef = React.useRef(new Chess());
  const reportedRef = React.useRef(false);

  React.useEffect(() => {
    chessRef.current = new Chess();
    setFen(chessRef.current.fen());
    setSelected(null);
    setHintMove(null);
    setThinking(false);
    setSeconds(0);
    reportedRef.current = false;
  }, [restartKey, mode, difficulty]);

  React.useEffect(() => {
    if (paused) return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [paused]);

  const chess = React.useMemo(() => new Chess(fen), [fen]);
  const isAiTurn = mode === "VS_AI" && chess.turn() === "b" && !chess.isGameOver();

  const checkEnd = React.useCallback(
    (c: Chess) => {
      if (!c.isGameOver() || reportedRef.current) return;
      reportedRef.current = true;
      if (c.isCheckmate()) {
        const winner = c.turn() === "w" ? "Black" : "White";
        const won = mode === "SOLO" || winner === "White";
        reportGameOver({
          score: won ? 500 : 100,
          won,
          summary: `Checkmate! ${winner} wins.`,
        });
      } else {
        reportGameOver({
          score: 200,
          won: false,
          summary: "Draw by stalemate or repetition.",
        });
      }
    },
    [mode, reportGameOver]
  );

  // Trigger AI move on Black's turn
  React.useEffect(() => {
    if (!isAiTurn || paused) return;
    setThinking(true);
    const timer = setTimeout(() => {
      const move = pickChessBotMove(chessRef.current.fen(), difficulty);
      if (move) {
        chessRef.current.move(move);
        setFen(chessRef.current.fen());
        sfx.move(soundVol);
        checkEnd(chessRef.current);
      }
      setThinking(false);
    }, 350);
    return () => clearTimeout(timer);
  }, [isAiTurn, paused, difficulty, soundVol, checkEnd]);

  const legalTargets = React.useMemo(() => {
    if (!selected || thinking || paused) return new Set<string>();
    try {
      const moves = chess.moves({ square: selected as Square, verbose: true });
      return new Set(moves.map((m) => m.to));
    } catch {
      return new Set<string>();
    }
  }, [chess, selected, thinking, paused]);

  const handleSquare = (sq: string, pieceColor?: "w" | "b") => {
    if (paused || thinking || chess.isGameOver()) return;
    if (mode === "VS_AI" && chess.turn() === "b") return;

    if (selected && legalTargets.has(sq)) {
      chessRef.current.move({ from: selected as Square, to: sq as Square, promotion: "q" });
      setFen(chessRef.current.fen());
      setSelected(null);
      setHintMove(null);
      sfx.move(soundVol);
      checkEnd(chessRef.current);
      return;
    }

    if (pieceColor === chess.turn()) {
      setSelected(sq === selected ? null : sq);
    } else {
      setSelected(null);
    }
  };

  const handleUndo = () => {
    if (thinking) return;
    chessRef.current.undo();
    if (mode === "VS_AI" && chessRef.current.turn() === "b") {
      chessRef.current.undo();
    }
    setFen(chessRef.current.fen());
    setSelected(null);
    setHintMove(null);
  };

  const handleHint = () => {
    if (thinking || chess.isGameOver()) return;
    const best = pickChessBotMove(chessRef.current.fen(), "hard");
    if (best) setHintMove({ from: best.from, to: best.to });
  };

  const board = chess.board();
  const history = chess.history();
  const files = ["a", "b", "c", "d", "e", "f", "g", "h"];

  // Captured pieces calculation
  const capturedByWhite: string[] = [];
  const capturedByBlack: string[] = [];
  for (const m of chess.history({ verbose: true })) {
    if (m.captured) {
      const glyph = PIECE_UNICODE[`${m.color === "w" ? "b" : "w"}${m.captured}`];
      if (m.color === "w") capturedByWhite.push(glyph);
      else capturedByBlack.push(glyph);
    }
  }

  return (
    <div className="flex flex-col lg:flex-row items-center lg:items-start justify-center gap-6 w-full">
      <div className="flex flex-col items-center gap-3">
        <div className="flex w-full items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Badge variant={chess.turn() === "w" ? "primary" : "secondary"}>
              {chess.turn() === "w" ? "White's Turn" : "Black's Turn"}
            </Badge>
            {chess.isCheck() && <Badge variant="danger">Check!</Badge>}
            {thinking && (
              <Badge variant="warning" className="gap-1">
                <Bot className="h-3 w-3 animate-spin" />
                AI Thinking...
              </Badge>
            )}
          </div>
          <span className="font-mono text-xs text-slate-400">
            {Math.floor(seconds / 60)}:{(seconds % 60).toString().padStart(2, "0")}
          </span>
        </div>

        <div className="grid grid-cols-8 overflow-hidden rounded-2xl border-2 border-slate-700 shadow-2xl">
          {board.map((row, r) =>
            row.map((piece, f) => {
              const sq = `${files[f]}${8 - r}`;
              const isDark = (r + f) % 2 === 1;
              const isSelected = selected === sq;
              const isTarget = legalTargets.has(sq);
              const isHint = hintMove?.from === sq || hintMove?.to === sq;
              const glyph = piece ? PIECE_UNICODE[`${piece.color}${piece.type}`] : "";

              return (
                <button
                  key={sq}
                  onClick={() => handleSquare(sq, piece?.color)}
                  aria-label={sq}
                  className={cn(
                    "relative flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center text-2xl sm:text-3xl select-none cursor-pointer",
                    isDark ? "bg-slate-700" : "bg-slate-300",
                    isSelected && "ring-2 ring-inset ring-blue-400 bg-blue-500/40",
                    isHint && "ring-2 ring-inset ring-amber-400 bg-amber-400/30"
                  )}
                >
                  {glyph && (
                    <span
                      className={
                        piece?.color === "w"
                          ? "text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]"
                          : "text-slate-950"
                      }
                    >
                      {glyph}
                    </span>
                  )}
                  {isTarget && !piece && (
                    <span className="absolute h-3 w-3 rounded-full bg-blue-500/75" />
                  )}
                  {isTarget && piece && (
                    <span className="absolute inset-0.5 rounded-full border-2 border-rose-500" />
                  )}
                </button>
              );
            })
          )}
        </div>

        <div className="flex gap-2">
          <Button size="sm" variant="secondary" onClick={handleUndo} disabled={history.length === 0 || thinking}>
            <Undo2 className="h-3.5 w-3.5" />
            Undo
          </Button>
          <Button size="sm" variant="outline" onClick={handleHint} disabled={thinking}>
            <Lightbulb className="h-3.5 w-3.5 text-amber-400" />
            Hint
          </Button>
        </div>
      </div>

      {/* Captured & History */}
      <div className="w-full lg:w-56 space-y-3">
        <div className="rounded-2xl border border-slate-800 bg-[#121827] p-3 space-y-2">
          <p className="text-[11px] font-semibold uppercase text-slate-400">Captured</p>
          <div className="text-base min-h-[24px]">{capturedByWhite.join(" ") || "—"}</div>
          <div className="text-base min-h-[24px]">{capturedByBlack.join(" ") || "—"}</div>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-[#121827] p-3">
          <p className="text-[11px] font-semibold uppercase text-slate-400 mb-2">Move History</p>
          <div className="max-h-56 overflow-y-auto grid grid-cols-2 gap-1 text-xs font-mono">
            {history.map((san, i) => (
              <div key={i} className="rounded bg-slate-800/60 px-2 py-1 text-slate-200">
                {i % 2 === 0 ? `${Math.floor(i / 2) + 1}. ` : ""}
                {san}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
