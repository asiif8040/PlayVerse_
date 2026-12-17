"use client";

import * as React from "react";
import type { BotDifficulty, PlayMode } from "@playverse/shared-types";
import {
  checkConnectFourWinner,
  CONNECT_FOUR_COLS,
  createConnectFourBoard,
  getLowestAvailableRow,
  pickConnectFourBotMove,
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

export default function ConnectFourSoloGame({
  mode,
  difficulty,
  paused,
  restartKey,
  soundVol,
  reportGameOver,
}: Props) {
  const [board, setBoard] = React.useState(createConnectFourBoard);
  const [turn, setTurn] = React.useState<1 | 2>(1);
  const [winCells, setWinCells] = React.useState<number[] | null>(null);
  const [finished, setFinished] = React.useState(false);

  React.useEffect(() => {
    setBoard(createConnectFourBoard());
    setTurn(1);
    setWinCells(null);
    setFinished(false);
  }, [restartKey, mode, difficulty]);

  const drop = React.useCallback(
    (col: number, disc: 1 | 2, curBoard: number[]) => {
      const row = getLowestAvailableRow(curBoard, col);
      if (row === -1) return;
      const next = [...curBoard];
      next[row * CONNECT_FOUR_COLS + col] = disc;
      setBoard(next);
      sfx.move(soundVol);

      const res = checkConnectFourWinner(next);
      if (res.winner) {
        setWinCells(res.winningCells);
        setFinished(true);
        if (res.winner === "draw") {
          reportGameOver({ score: 80, won: false, summary: "Board full — Draw!" });
        } else {
          const won = mode === "LOCAL_MULTIPLAYER" || res.winner === 1;
          reportGameOver({
            score: won ? 250 : 40,
            won,
            summary:
              mode === "VS_AI"
                ? res.winner === 1
                  ? "You beat the AI!"
                  : "AI Bot connected four!"
                : `Player ${res.winner === 1 ? "Crimson" : "Gold"} wins!`,
          });
        }
        return;
      }
      setTurn(disc === 1 ? 2 : 1);
    },
    [mode, reportGameOver, soundVol]
  );

  React.useEffect(() => {
    if (paused || finished || mode !== "VS_AI" || turn !== 2) return;
    const t = setTimeout(() => {
      const col = pickConnectFourBotMove(board, 2, difficulty);
      if (col !== -1) drop(col, 2, board);
    }, 360);
    return () => clearTimeout(t);
  }, [paused, finished, mode, turn, board, difficulty, drop]);

  return (
    <div className="flex flex-col items-center gap-5 w-full">
      <Badge variant={turn === 1 ? "danger" : "warning"}>
        {mode === "VS_AI"
          ? turn === 1
            ? "Your Turn (Crimson)"
            : "AI Bot Thinking (Gold)..."
          : `Player ${turn === 1 ? "Crimson" : "Gold"}'s Turn`}
      </Badge>

      <div className="rounded-3xl border border-slate-700/80 bg-[#141E33] p-3 sm:p-4 shadow-2xl">
        <div className="grid grid-cols-7 gap-2 sm:gap-2.5">
          {board.map((cell, idx) => {
            const col = idx % CONNECT_FOUR_COLS;
            const isWin = winCells?.includes(idx);
            const disabled = paused || finished || (mode === "VS_AI" && turn === 2);
            return (
              <button
                key={idx}
                disabled={disabled}
                onClick={() => drop(col, turn, board)}
                className={cn(
                  "h-10 w-10 sm:h-12 sm:w-12 rounded-full border-2 transition-all",
                  !disabled ? "cursor-pointer hover:border-blue-400/50" : "cursor-default",
                  cell === 0 && "bg-[#070B14] border-slate-800",
                  cell === 1 && "bg-rose-500 border-rose-300/70",
                  cell === 2 && "bg-amber-400 border-amber-200/70",
                  isWin && "ring-4 ring-emerald-400"
                )}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
