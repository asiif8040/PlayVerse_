"use client";

import * as React from "react";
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

const SYMBOLS = ["⚡", "🚀", "💎", "🔥", "🎮", "🛡️", "🌟", "👾", "🎯", "🧩", "🌀", "⚔️", "🏆", "🔮", "🛸", "🎵", "🧬", "🦊"];

export default function MemoryMatchGame({ paused, restartKey, soundVol, reportGameOver }: Props) {
  const [pairsCount, setPairsCount] = React.useState(8); // 4x4 default
  const [cards, setCards] = React.useState<{ id: number; sym: string; matched: boolean }[]>([]);
  const [flipped, setFlipped] = React.useState<number[]>([]);
  const [moves, setMoves] = React.useState(0);
  const [seconds, setSeconds] = React.useState(0);

  React.useEffect(() => {
    const chosen = SYMBOLS.slice(0, pairsCount);
    const deck = [...chosen, ...chosen]
      .sort(() => Math.random() - 0.5)
      .map((sym, id) => ({ id, sym, matched: false }));
    setCards(deck);
    setFlipped([]);
    setMoves(0);
    setSeconds(0);
  }, [pairsCount, restartKey]);

  React.useEffect(() => {
    if (paused) return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [paused]);

  const handleFlip = (idx: number) => {
    if (paused || flipped.length >= 2 || flipped.includes(idx) || cards[idx]?.matched) return;
    sfx.click(soundVol);
    const nextFlipped = [...flipped, idx];
    setFlipped(nextFlipped);

    if (nextFlipped.length === 2) {
      const nextMoves = moves + 1;
      setMoves(nextMoves);
      const [a, b] = nextFlipped;
      if (cards[a].sym === cards[b].sym) {
        sfx.coin(soundVol);
        const nextCards = cards.map((c, i) =>
          i === a || i === b ? { ...c, matched: true } : c
        );
        setCards(nextCards);
        setFlipped([]);

        if (nextCards.every((c) => c.matched)) {
          reportGameOver({
            score: Math.max(100, pairsCount * 100 - nextMoves * 10 - seconds),
            won: true,
            summary: `Matched all ${pairsCount} pairs in ${nextMoves} moves (${seconds}s)!`,
          });
        }
      } else {
        setTimeout(() => setFlipped([]), 650);
      }
    }
  };

  const cols = pairsCount === 8 ? "grid-cols-4" : "grid-cols-6";

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      <div className="flex gap-2">
        <Button size="sm" variant={pairsCount === 8 ? "primary" : "secondary"} onClick={() => setPairsCount(8)}>
          4x4 (8 Pairs)
        </Button>
        <Button size="sm" variant={pairsCount === 12 ? "primary" : "secondary"} onClick={() => setPairsCount(12)}>
          6x4 (12 Pairs)
        </Button>
      </div>

      <div className="flex gap-3 text-xs">
        <Badge variant="primary">Moves: {moves}</Badge>
        <Badge variant="default" className="font-mono">{seconds}s</Badge>
      </div>

      <div className={cn("grid gap-2.5", cols)}>
        {cards.map((c, idx) => {
          const shown = c.matched || flipped.includes(idx);
          return (
            <button
              key={c.id}
              onClick={() => handleFlip(idx)}
              className={cn(
                "flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-2xl border text-2xl sm:text-3xl transition-all duration-200 cursor-pointer",
                shown
                  ? "border-violet-500/60 bg-violet-500/20 scale-100"
                  : "border-slate-800 bg-[#121827] hover:border-blue-500/40"
              )}
            >
              {shown ? c.sym : "?"}
            </button>
          );
        })}
      </div>
    </div>
  );
}
