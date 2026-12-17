"use client";

import * as React from "react";
import type { BotDifficulty } from "@playverse/shared-types";
import { generateSudoku } from "@playverse/game-core";
import { Lightbulb, Pencil, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { sfx } from "@/lib/audio/sfx";
import { cn } from "@/lib/utils";

interface Props {
  paused: boolean;
  restartKey: number;
  soundVol: number;
  reportGameOver: (res: { score: number; won: boolean; summary: string }) => void;
}

export default function SudokuGame({ paused, restartKey, soundVol, reportGameOver }: Props) {
  const [difficulty, setDifficulty] = React.useState<BotDifficulty>("medium");
  const [isDaily, setIsDaily] = React.useState(false);
  const [puzzle, setPuzzle] = React.useState<number[]>([]);
  const [solution, setSolution] = React.useState<number[]>([]);
  const [board, setBoard] = React.useState<number[]>([]);
  const [notes, setNotes] = React.useState<Record<number, number[]>>({});
  const [notesMode, setNotesMode] = React.useState(false);
  const [selected, setSelected] = React.useState<number | null>(null);
  const [mistakes, setMistakes] = React.useState(0);
  const [seconds, setSeconds] = React.useState(0);

  const initGame = React.useCallback((diff: BotDifficulty, daily: boolean) => {
    const seed = daily
      ? Number(new Date().toISOString().slice(0, 10).replace(/-/g, ""))
      : undefined;
    const gen = generateSudoku(diff, seed);
    setPuzzle(gen.puzzle);
    setSolution(gen.solution);
    setBoard([...gen.puzzle]);
    setNotes({});
    setSelected(null);
    setMistakes(0);
    setSeconds(0);
  }, []);

  React.useEffect(() => {
    initGame(difficulty, isDaily);
  }, [difficulty, isDaily, restartKey, initGame]);

  React.useEffect(() => {
    if (paused) return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [paused]);

  const enterNumber = React.useCallback(
    (num: number) => {
      if (paused || selected === null || puzzle[selected] !== 0) return;

      if (notesMode) {
        setNotes((prev) => {
          const cur = prev[selected] ?? [];
          const next = cur.includes(num) ? cur.filter((n) => n !== num) : [...cur, num].sort();
          return { ...prev, [selected]: next };
        });
        sfx.click(soundVol);
        return;
      }

      if (solution[selected] === num) {
        const nextBoard = [...board];
        nextBoard[selected] = num;
        setBoard(nextBoard);
        sfx.coin(soundVol);

        if (nextBoard.every((v, i) => v === solution[i])) {
          const score = Math.max(100, 1000 - seconds * 2 - mistakes * 100);
          reportGameOver({
            score,
            won: true,
            summary: `Solved in ${Math.floor(seconds / 60)}m ${seconds % 60}s with ${mistakes} mistakes!`,
          });
        }
      } else {
        const nextMistakes = mistakes + 1;
        setMistakes(nextMistakes);
        sfx.hit(soundVol);
        if (nextMistakes >= 3) {
          reportGameOver({
            score: 50,
            won: false,
            summary: "3 mistakes reached! Try again.",
          });
        }
      }
    },
    [paused, selected, puzzle, notesMode, solution, board, mistakes, seconds, soundVol, reportGameOver]
  );

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key >= "1" && e.key <= "9") enterNumber(Number(e.key));
      if (e.key.toLowerCase() === "n") setNotesMode((v) => !v);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [enterNumber]);

  const handleHint = () => {
    if (paused) return;
    const emptyIdx = board.findIndex((v) => v === 0);
    if (emptyIdx === -1) return;
    const nextBoard = [...board];
    nextBoard[emptyIdx] = solution[emptyIdx];
    setBoard(nextBoard);
    setSelected(emptyIdx);
    sfx.move(soundVol);
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        {(["easy", "medium", "hard", "expert"] as const).map((d) => (
          <Button
            key={d}
            size="sm"
            variant={!isDaily && difficulty === d ? "primary" : "secondary"}
            onClick={() => {
              setIsDaily(false);
              setDifficulty(d);
            }}
            className="capitalize"
          >
            {d}
          </Button>
        ))}
        <Button
          size="sm"
          variant={isDaily ? "primary" : "outline"}
          onClick={() => setIsDaily(true)}
        >
          <Calendar className="h-3.5 w-3.5" />
          Daily Challenge
        </Button>
      </div>

      <div className="flex items-center gap-4 text-xs">
        <Badge variant={mistakes >= 2 ? "danger" : "default"}>
          Mistakes: {mistakes} / 3
        </Badge>
        <Badge variant="primary" className="font-mono">
          {Math.floor(seconds / 60)}:{(seconds % 60).toString().padStart(2, "0")}
        </Badge>
      </div>

      {/* 9x9 Grid */}
      <div className="grid grid-cols-9 border-2 border-blue-500/50 rounded-xl overflow-hidden bg-slate-900">
        {board.map((val, idx) => {
          const r = Math.floor(idx / 9);
          const c = idx % 9;
          const isGiven = puzzle[idx] !== 0;
          const isSel = selected === idx;
          const cellNotes = notes[idx] ?? [];

          return (
            <button
              key={idx}
              onClick={() => setSelected(idx)}
              className={cn(
                "flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center text-base sm:text-lg font-bold border border-slate-800/80 cursor-pointer transition-colors",
                c % 3 === 2 && c !== 8 && "border-r-2 border-r-blue-500/40",
                r % 3 === 2 && r !== 8 && "border-b-2 border-b-blue-500/40",
                isSel ? "bg-blue-500/30" : isGiven ? "bg-[#121827]" : "bg-[#0B0F1A]",
                isGiven ? "text-slate-200" : "text-cyan-300"
              )}
            >
              {val !== 0 ? (
                val
              ) : cellNotes.length > 0 ? (
                <span className="text-[9px] leading-tight text-slate-400 grid grid-cols-3 w-full px-0.5">
                  {cellNotes.slice(0, 6).join("")}
                </span>
              ) : (
                ""
              )}
            </button>
          );
        })}
      </div>

      {/* Number Pad */}
      <div className="flex flex-wrap items-center justify-center gap-1.5">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
          <Button
            key={n}
            size="sm"
            variant="secondary"
            className="w-9 h-9 p-0 font-bold"
            onClick={() => enterNumber(n)}
          >
            {n}
          </Button>
        ))}
        <Button
          size="sm"
          variant={notesMode ? "primary" : "outline"}
          onClick={() => setNotesMode((v) => !v)}
        >
          <Pencil className="h-3.5 w-3.5" />
          Notes
        </Button>
        <Button size="sm" variant="outline" onClick={handleHint}>
          <Lightbulb className="h-3.5 w-3.5 text-amber-400" />
          Hint
        </Button>
      </div>
    </div>
  );
}
