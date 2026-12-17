"use client";

import * as React from "react";
import { Flag, Bomb } from "lucide-react";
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

interface Cell {
  mine: boolean;
  revealed: boolean;
  flagged: boolean;
  adjacent: number;
}

const PRESETS = {
  beginner: { rows: 9, cols: 9, mines: 10 },
  intermediate: { rows: 14, cols: 14, mines: 28 },
  expert: { rows: 16, cols: 20, mines: 50 },
};

export default function MinesweeperGame({ paused, restartKey, soundVol, reportGameOver }: Props) {
  const [preset, setPreset] = React.useState<keyof typeof PRESETS>("beginner");
  const [flagMode, setFlagMode] = React.useState(false);
  const [grid, setGrid] = React.useState<Cell[]>([]);
  const [started, setStarted] = React.useState(false);
  const [seconds, setSeconds] = React.useState(0);
  const [bestTime, setBestTime] = React.useState<number | null>(null);

  const cfg = PRESETS[preset];

  const initGrid = React.useCallback(() => {
    const cells: Cell[] = Array.from({ length: cfg.rows * cfg.cols }, () => ({
      mine: false,
      revealed: false,
      flagged: false,
      adjacent: 0,
    }));
    setGrid(cells);
    setStarted(false);
    setSeconds(0);
  }, [cfg.rows, cfg.cols]);

  React.useEffect(() => {
    initGrid();
  }, [initGrid, restartKey]);

  React.useEffect(() => {
    if (!started || paused) return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [started, paused]);

  const placeMines = (firstIdx: number, base: Cell[]): Cell[] => {
    const next = base.map((c) => ({ ...c }));
    let placed = 0;
    while (placed < cfg.mines) {
      const idx = Math.floor(Math.random() * next.length);
      if (idx !== firstIdx && !next[idx].mine) {
        next[idx].mine = true;
        placed++;
      }
    }
    for (let r = 0; r < cfg.rows; r++) {
      for (let c = 0; c < cfg.cols; c++) {
        if (next[r * cfg.cols + c].mine) continue;
        let count = 0;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const nr = r + dr;
            const nc = c + dc;
            if (nr >= 0 && nr < cfg.rows && nc >= 0 && nc < cfg.cols) {
              if (next[nr * cfg.cols + nc].mine) count++;
            }
          }
        }
        next[r * cfg.cols + c].adjacent = count;
      }
    }
    return next;
  };

  const revealCell = (idx: number) => {
    if (paused) return;
    let next = !started ? placeMines(idx, grid) : grid.map((c) => ({ ...c }));
    if (!started) setStarted(true);

    if (flagMode) {
      if (!next[idx].revealed) {
        next[idx].flagged = !next[idx].flagged;
        setGrid(next);
        sfx.click(soundVol);
      }
      return;
    }

    if (next[idx].revealed || next[idx].flagged) return;

    if (next[idx].mine) {
      next = next.map((c) => (c.mine ? { ...c, revealed: true } : c));
      setGrid(next);
      sfx.hit(soundVol);
      reportGameOver({ score: 25, won: false, summary: "Boom! You hit a mine." });
      return;
    }

    // Flood fill
    const queue = [idx];
    while (queue.length > 0) {
      const cur = queue.shift()!;
      if (next[cur].revealed || next[cur].flagged) continue;
      next[cur].revealed = true;
      if (next[cur].adjacent === 0) {
        const r = Math.floor(cur / cfg.cols);
        const c = cur % cfg.cols;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const nr = r + dr;
            const nc = c + dc;
            if (nr >= 0 && nr < cfg.rows && nc >= 0 && nc < cfg.cols) {
              const ni = nr * cfg.cols + nc;
              if (!next[ni].revealed && !next[ni].mine) queue.push(ni);
            }
          }
        }
      }
    }

    setGrid(next);
    sfx.move(soundVol);

    const unrevealedSafe = next.filter((c) => !c.mine && !c.revealed).length;
    if (unrevealedSafe === 0) {
      setBestTime((prev) => (prev === null ? seconds : Math.min(prev, seconds)));
      reportGameOver({
        score: Math.max(150, 800 - seconds * 5),
        won: true,
        summary: `Cleared all ${cfg.mines} mines in ${seconds}s!`,
      });
    }
  };

  const toggleFlag = (e: React.MouseEvent, idx: number) => {
    e.preventDefault();
    if (paused || grid[idx]?.revealed) return;
    const next = grid.map((c, i) => (i === idx ? { ...c, flagged: !c.flagged } : c));
    setGrid(next);
    sfx.click(soundVol);
  };

  const flagsLeft = cfg.mines - grid.filter((c) => c.flagged).length;

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      <div className="flex flex-wrap items-center justify-center gap-2">
        {(["beginner", "intermediate", "expert"] as const).map((p) => (
          <Button
            key={p}
            size="sm"
            variant={preset === p ? "primary" : "secondary"}
            onClick={() => setPreset(p)}
            className="capitalize"
          >
            {p}
          </Button>
        ))}
        <Button
          size="sm"
          variant={flagMode ? "danger" : "outline"}
          onClick={() => setFlagMode((v) => !v)}
        >
          <Flag className="h-3.5 w-3.5" />
          {flagMode ? "Flag Mode ON" : "Flag Mode"}
        </Button>
      </div>

      <div className="flex items-center gap-3 text-xs">
        <Badge variant="danger">Mines Left: {flagsLeft}</Badge>
        <Badge variant="primary" className="font-mono">{seconds}s</Badge>
        {bestTime !== null && <Badge variant="success">Best: {bestTime}s</Badge>}
      </div>

      <div className="overflow-x-auto max-w-full">
        <div
          className="grid gap-1 p-2 rounded-2xl bg-[#121827] border border-slate-800"
          style={{ gridTemplateColumns: `repeat(${cfg.cols}, minmax(26px, 30px))` }}
        >
          {grid.map((cell, idx) => (
            <button
              key={idx}
              onClick={() => revealCell(idx)}
              onContextMenu={(e) => toggleFlag(e, idx)}
              className={cn(
                "flex h-7 w-7 items-center justify-center rounded-md text-xs font-bold select-none cursor-pointer transition-colors",
                cell.revealed
                  ? cell.mine
                    ? "bg-rose-500/30 text-rose-300 border border-rose-500/50"
                    : "bg-[#090D16] text-slate-200 border border-slate-800/50"
                  : "bg-slate-700/80 hover:bg-slate-600/80 border border-slate-600/50"
              )}
            >
              {cell.revealed ? (
                cell.mine ? (
                  <Bomb className="h-3.5 w-3.5" />
                ) : cell.adjacent > 0 ? (
                  cell.adjacent
                ) : (
                  ""
                )
              ) : cell.flagged ? (
                <Flag className="h-3.5 w-3.5 text-rose-400" />
              ) : (
                ""
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
