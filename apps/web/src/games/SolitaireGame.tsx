"use client";

import * as React from "react";
import { Undo2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { sfx } from "@/lib/audio/sfx";
import { cn } from "@/lib/utils";

interface CardObj {
  id: string;
  suit: "♠" | "♥" | "♣" | "♦";
  rank: number; // 1-13
  faceUp: boolean;
}

interface KlondikeState {
  stock: CardObj[];
  waste: CardObj[];
  foundations: CardObj[][];
  tableau: CardObj[][];
  score: number;
}

interface Props {
  paused: boolean;
  restartKey: number;
  soundVol: number;
  reportGameOver: (res: { score: number; won: boolean; summary: string }) => void;
}

const SUITS: CardObj["suit"][] = ["♠", "♥", "♣", "♦"];
const RANK_LABEL = (r: number) =>
  r === 1 ? "A" : r === 11 ? "J" : r === 12 ? "Q" : r === 13 ? "K" : String(r);
const isRed = (s: CardObj["suit"]) => s === "♥" || s === "♦";

function dealKlondike(): KlondikeState {
  const deck: CardObj[] = [];
  for (const suit of SUITS) {
    for (let rank = 1; rank <= 13; rank++) {
      deck.push({ id: `${suit}-${rank}`, suit, rank, faceUp: false });
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }

  const tableau: CardObj[][] = Array.from({ length: 7 }, () => []);
  let cursor = 0;
  for (let col = 0; col < 7; col++) {
    for (let row = 0; row <= col; row++) {
      const card = { ...deck[cursor++], faceUp: row === col };
      tableau[col].push(card);
    }
  }

  return {
    stock: deck.slice(cursor),
    waste: [],
    foundations: [[], [], [], []],
    tableau,
    score: 0,
  };
}

export default function SolitaireGame({ paused, restartKey, soundVol, reportGameOver }: Props) {
  const [drawCount, setDrawCount] = React.useState<1 | 3>(1);
  const [game, setGame] = React.useState<KlondikeState>(() => dealKlondike());
  const [history, setHistory] = React.useState<KlondikeState[]>([]);
  const [selected, setSelected] = React.useState<{
    source: "waste" | "tableau";
    col?: number;
    idx?: number;
  } | null>(null);
  const [seconds, setSeconds] = React.useState(0);

  React.useEffect(() => {
    setGame(dealKlondike());
    setHistory([]);
    setSelected(null);
    setSeconds(0);
  }, [restartKey]);

  React.useEffect(() => {
    if (paused) return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [paused]);

  const commit = (next: KlondikeState) => {
    setHistory((h) => [...h.slice(-20), game]);
    setGame(next);
    setSelected(null);
    sfx.move(soundVol);

    const totalFoundation = next.foundations.reduce((acc, f) => acc + f.length, 0);
    if (totalFoundation === 52) {
      reportGameOver({
        score: next.score + Math.max(100, 600 - seconds),
        won: true,
        summary: `Cleared Klondike Solitaire in ${seconds}s!`,
      });
    }
  };

  const drawFromStock = () => {
    if (paused) return;
    const next = structuredClone(game);
    if (next.stock.length === 0) {
      next.stock = next.waste.reverse().map((c) => ({ ...c, faceUp: false }));
      next.waste = [];
    } else {
      for (let i = 0; i < drawCount && next.stock.length > 0; i++) {
        const c = next.stock.pop()!;
        c.faceUp = true;
        next.waste.push(c);
      }
    }
    commit(next);
  };

  const tryMoveToFoundation = (card: CardObj, removeFn: (s: KlondikeState) => void) => {
    const fIdx = game.foundations.findIndex((f) => {
      if (f.length === 0) return card.rank === 1;
      const top = f[f.length - 1];
      return top.suit === card.suit && top.rank + 1 === card.rank;
    });
    if (fIdx === -1) return false;
    const next = structuredClone(game);
    removeFn(next);
    next.foundations[fIdx].push({ ...card, faceUp: true });
    next.score += 15;
    commit(next);
    return true;
  };

  const handleTableauClick = (col: number, idx: number) => {
    if (paused) return;
    const pile = game.tableau[col];

    if (!selected) {
      if (pile.length === 0 || !pile[idx].faceUp) return;
      setSelected({ source: "tableau", col, idx });
      return;
    }

    // Attempt move to this column
    const movingCards: CardObj[] =
      selected.source === "waste"
        ? [game.waste[game.waste.length - 1]]
        : game.tableau[selected.col!].slice(selected.idx!);

    const lead = movingCards[0];
    const targetTop = pile[pile.length - 1];
    const canPlace =
      pile.length === 0
        ? lead.rank === 13
        : targetTop.faceUp &&
          isRed(targetTop.suit) !== isRed(lead.suit) &&
          targetTop.rank === lead.rank + 1;

    if (canPlace) {
      const next = structuredClone(game);
      if (selected.source === "waste") {
        next.waste.pop();
      } else {
        const src = next.tableau[selected.col!];
        src.splice(selected.idx!);
        if (src.length > 0) src[src.length - 1].faceUp = true;
      }
      next.tableau[col].push(...movingCards);
      next.score += 5;
      commit(next);
    } else {
      setSelected(null);
    }
  };

  const handleDoubleClickCard = (source: "waste" | "tableau", col?: number) => {
    if (source === "waste" && game.waste.length > 0) {
      const top = game.waste[game.waste.length - 1];
      tryMoveToFoundation(top, (s) => s.waste.pop());
    } else if (source === "tableau" && col !== undefined && game.tableau[col].length > 0) {
      const pile = game.tableau[col];
      const top = pile[pile.length - 1];
      tryMoveToFoundation(top, (s) => {
        s.tableau[col].pop();
        if (s.tableau[col].length > 0) s.tableau[col][s.tableau[col].length - 1].faceUp = true;
      });
    }
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      <div className="flex flex-wrap items-center justify-between gap-3 w-full max-w-3xl">
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant={drawCount === 1 ? "primary" : "secondary"}
            onClick={() => setDrawCount(1)}
          >
            Draw 1
          </Button>
          <Button
            size="sm"
            variant={drawCount === 3 ? "primary" : "secondary"}
            onClick={() => setDrawCount(3)}
          >
            Draw 3
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={history.length === 0}
            onClick={() => {
              const prev = history[history.length - 1];
              setHistory((h) => h.slice(0, -1));
              setGame(prev);
            }}
          >
            <Undo2 className="h-3.5 w-3.5" />
            Undo
          </Button>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="primary">Score: {game.score}</Badge>
          <Badge variant="default" className="font-mono">{seconds}s</Badge>
        </div>
      </div>

      {/* Top Row: Stock, Waste, Foundations */}
      <div className="grid grid-cols-7 gap-2 w-full max-w-3xl">
        <button
          onClick={drawFromStock}
          className="h-20 sm:h-24 rounded-xl border border-blue-500/40 bg-blue-950/60 text-xs font-bold text-blue-200 cursor-pointer hover:bg-blue-900/60"
        >
          Stock ({game.stock.length})
        </button>

        <button
          onClick={() =>
            game.waste.length > 0 && setSelected({ source: "waste" })
          }
          onDoubleClick={() => handleDoubleClickCard("waste")}
          className={cn(
            "h-20 sm:h-24 rounded-xl border flex items-center justify-center text-base font-bold cursor-pointer",
            game.waste.length > 0
              ? "bg-slate-100 border-slate-300"
              : "bg-slate-900/50 border-slate-800 text-slate-600",
            selected?.source === "waste" && "ring-2 ring-blue-400"
          )}
        >
          {game.waste.length > 0 ? (
            <span className={isRed(game.waste[game.waste.length - 1].suit) ? "text-rose-600" : "text-slate-900"}>
              {RANK_LABEL(game.waste[game.waste.length - 1].rank)}
              {game.waste[game.waste.length - 1].suit}
            </span>
          ) : (
            "Waste"
          )}
        </button>

        <div />

        {game.foundations.map((f, i) => {
          const top = f[f.length - 1];
          return (
            <button
              key={i}
              onClick={() => {
                if (!selected) return;
                if (selected.source === "waste" && game.waste.length > 0) {
                  handleDoubleClickCard("waste");
                } else if (selected.source === "tableau" && selected.col !== undefined) {
                  handleDoubleClickCard("tableau", selected.col);
                }
              }}
              className="h-20 sm:h-24 rounded-xl border border-emerald-500/30 bg-emerald-950/20 flex items-center justify-center text-base font-bold cursor-pointer"
            >
              {top ? (
                <span className={isRed(top.suit) ? "text-rose-400" : "text-slate-100"}>
                  {RANK_LABEL(top.rank)}
                  {top.suit}
                </span>
              ) : (
                <Sparkles className="h-4 w-4 text-emerald-500/40" />
              )}
            </button>
          );
        })}
      </div>

      {/* Tableau */}
      <div className="grid grid-cols-7 gap-2 w-full max-w-3xl items-start">
        {game.tableau.map((pile, col) => (
          <div key={col} className="space-y-1 min-h-[180px]">
            {pile.length === 0 ? (
              <button
                onClick={() => handleTableauClick(col, 0)}
                className="w-full h-16 rounded-xl border border-dashed border-slate-800 text-[10px] text-slate-600 cursor-pointer"
              >
                K
              </button>
            ) : (
              pile.map((card, idx) => {
                const isSel =
                  selected?.source === "tableau" &&
                  selected.col === col &&
                  (selected.idx ?? 0) <= idx;
                return (
                  <button
                    key={card.id}
                    onClick={() => handleTableauClick(col, idx)}
                    onDoubleClick={() =>
                      idx === pile.length - 1 && handleDoubleClickCard("tableau", col)
                    }
                    className={cn(
                      "w-full h-9 sm:h-10 rounded-lg border text-xs sm:text-sm font-bold flex items-center justify-center cursor-pointer transition-transform",
                      card.faceUp
                        ? "bg-slate-100 border-slate-300"
                        : "bg-slate-800 border-slate-700 text-slate-500",
                      isSel && "ring-2 ring-blue-400 -translate-y-0.5"
                    )}
                  >
                    {card.faceUp ? (
                      <span className={isRed(card.suit) ? "text-rose-600" : "text-slate-900"}>
                        {RANK_LABEL(card.rank)}
                        {card.suit}
                      </span>
                    ) : (
                      "••"
                    )}
                  </button>
                );
              })
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
