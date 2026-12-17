"use client";

import * as React from "react";
import type { BotDifficulty, PlayMode } from "@playverse/shared-types";
import {
  checkTicTacToeWinner,
  createTicTacToeBoard,
  isValidTicTacToeMove,
  pickTicTacToeBotMove,
} from "@playverse/game-core";
import { Badge } from "@/components/ui/badge";
import { sfx } from "@/lib/audio/sfx";
import { cn } from "@/lib/utils";

interface Props {
  mode: PlayMode;
  difficulty: BotDifficulty;
  paused: boolean;
  restartKey: number;
  soundVol: number;
  reportGameOver: (res: { score: number; won: boolean; summary: string }) => void;
}

export default function TicTacToeSoloGame({
  mode,
  difficulty,
  paused,
  restartKey,
  soundVol,
  reportGameOver,
}: Props) {
  const [board, setBoard] = React.useState(createTicTacToeBoard);
  const [turn, setTurn] = React.useState<"X" | "O">("X");
  const [winLine, setWinLine] = React.useState<number[] | null>(null);
  const [finished, setFinished] = React.useState(false);

  React.useEffect(() => {
    setBoard(createTicTacToeBoard());
    setTurn("X");
    setWinLine(null);
    setFinished(false);
  }, [restartKey, mode, difficulty]);

  const applyMove = React.useCallback(
    (idx: number, mark: "X" | "O", curBoard: typeof board) => {
      if (!isValidTicTacToeMove(curBoard, idx)) return;
      const next = [...curBoard];
      next[idx] = mark;
      setBoard(next);
      sfx.move(soundVol);

      const res = checkTicTacToeWinner(next);
      if (res.winner) {
        setWinLine(res.winningLine);
        setFinished(true);
        if (res.winner === "draw") {
          reportGameOver({ score: 50, won: false, summary: "Draw!" });
        } else {
          const won = mode === "LOCAL_MULTIPLAYER" || res.winner === "X";
          reportGameOver({
            score: won ? 150 : 25,
            won,
            summary:
              mode === "VS_AI"
                ? res.winner === "X"
                  ? "You defeated the AI!"
                  : "AI Bot wins this round!"
                : `Player ${res.winner} wins!`,
          });
        }
        return;
      }
      setTurn(mark === "X" ? "O" : "X");
    },
    [mode, reportGameOver, soundVol]
  );

  React.useEffect(() => {
    if (paused || finished || mode !== "VS_AI" || turn !== "O") return;
    const t = setTimeout(() => {
      const botIdx = pickTicTacToeBotMove(board, "O", difficulty);
      if (botIdx !== -1) applyMove(botIdx, "O", board);
    }, 320);
    return () => clearTimeout(t);
  }, [paused, finished, mode, turn, board, difficulty, applyMove]);

  return (
    <div className="flex flex-col items-center gap-6 w-full">
      <div className="flex items-center gap-3">
        <Badge variant="primary">
          {mode === "VS_AI"
            ? turn === "X"
              ? "Your Turn (X)"
              : "AI Bot Thinking (O)..."
            : `Player ${turn}'s Turn`}
        </Badge>
      </div>

      <div className="grid grid-cols-3 gap-3 w-full max-w-[340px] aspect-square">
        {board.map((cell, idx) => {
          const isWin = winLine?.includes(idx);
          const disabled =
            paused || finished || cell !== "" || (mode === "VS_AI" && turn === "O");
          return (
            <button
              key={idx}
              disabled={disabled}
              onClick={() => applyMove(idx, turn, board)}
              className={cn(
                "flex items-center justify-center rounded-2xl border text-5xl font-black transition-all select-none",
                isWin
                  ? "border-emerald-400 bg-emerald-500/20"
                  : "border-slate-800 bg-[#121827] hover:border-blue-500/50",
                !disabled ? "cursor-pointer hover:bg-[#172033]" : "cursor-default",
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
