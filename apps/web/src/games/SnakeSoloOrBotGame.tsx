"use client";

import * as React from "react";
import type { BotDifficulty, PlayMode } from "@playverse/shared-types";
import { ArrowUp, ArrowDown, ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { sfx } from "@/lib/audio/sfx";

interface Props {
  mode: PlayMode;
  difficulty: BotDifficulty;
  paused: boolean;
  restartKey: number;
  soundVol: number;
  reportGameOver: (res: { score: number; won: boolean; summary: string }) => void;
}

const GRID = 22;

export default function SnakeSoloOrBotGame({
  mode,
  difficulty,
  paused,
  restartKey,
  soundVol,
  reportGameOver,
}: Props) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const [score, setScore] = React.useState(0);
  const stateRef = React.useRef({
    player: [
      { x: 5, y: 11 },
      { x: 4, y: 11 },
      { x: 3, y: 11 },
    ],
    dir: "right" as "up" | "down" | "left" | "right",
    bot: [
      { x: 16, y: 11 },
      { x: 17, y: 11 },
      { x: 18, y: 11 },
    ],
    botDir: "left" as "up" | "down" | "left" | "right",
    botAlive: mode === "VS_AI",
    orb: { x: 11, y: 5 },
    score: 0,
    dead: false,
  });

  const setDir = React.useCallback((next: "up" | "down" | "left" | "right") => {
    const opp = { up: "down", down: "up", left: "right", right: "left" };
    if (opp[stateRef.current.dir] !== next) {
      stateRef.current.dir = next;
    }
  }, []);

  React.useEffect(() => {
    stateRef.current = {
      player: [
        { x: 5, y: 11 },
        { x: 4, y: 11 },
        { x: 3, y: 11 },
      ],
      dir: "right",
      bot: [
        { x: 16, y: 11 },
        { x: 17, y: 11 },
        { x: 18, y: 11 },
      ],
      botDir: "left",
      botAlive: mode === "VS_AI",
      orb: { x: 11, y: 5 },
      score: 0,
      dead: false,
    };
    setScore(0);
  }, [restartKey, mode]);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === "w" || k === "arrowup") {
        e.preventDefault();
        setDir("up");
      } else if (k === "s" || k === "arrowdown") {
        e.preventDefault();
        setDir("down");
      } else if (k === "a" || k === "arrowleft") {
        e.preventDefault();
        setDir("left");
      } else if (k === "d" || k === "arrowright") {
        e.preventDefault();
        setDir("right");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setDir]);

  React.useEffect(() => {
    const speedMs = difficulty === "easy" ? 135 : difficulty === "medium" ? 115 : 95;
    const t = setInterval(() => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (!canvas || !ctx || paused || stateRef.current.dead) return;

      const st = stateRef.current;
      const head = { ...st.player[0] };
      if (st.dir === "up") head.y--;
      if (st.dir === "down") head.y++;
      if (st.dir === "left") head.x--;
      if (st.dir === "right") head.x++;

      const hitWall = head.x < 0 || head.y < 0 || head.x >= GRID || head.y >= GRID;
      const hitSelf = st.player.some((s) => s.x === head.x && s.y === head.y);
      const hitBot = st.botAlive && st.bot.some((s) => s.x === head.x && s.y === head.y);

      if (hitWall || hitSelf || hitBot) {
        st.dead = true;
        reportGameOver({
          score: st.score,
          won: st.score >= 100,
          summary: `Final score: ${st.score} pts`,
        });
        return;
      }

      st.player.unshift(head);
      if (head.x === st.orb.x && head.y === st.orb.y) {
        st.score += 10;
        setScore(st.score);
        sfx.coin(soundVol);
        st.orb = {
          x: Math.floor(Math.random() * GRID),
          y: Math.floor(Math.random() * GRID),
        };
      } else {
        st.player.pop();
      }

      // AI Bot snake steering toward orb
      if (st.botAlive) {
        const bh = { ...st.bot[0] };
        const dx = st.orb.x - bh.x;
        const dy = st.orb.y - bh.y;
        const desired = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up";
        const opp = { up: "down", down: "up", left: "right", right: "left" };
        if (opp[st.botDir] !== desired) st.botDir = desired;

        if (st.botDir === "up") bh.y--;
        if (st.botDir === "down") bh.y++;
        if (st.botDir === "left") bh.x--;
        if (st.botDir === "right") bh.x++;

        if (
          bh.x < 0 ||
          bh.y < 0 ||
          bh.x >= GRID ||
          bh.y >= GRID ||
          st.player.some((s) => s.x === bh.x && s.y === bh.y)
        ) {
          st.botAlive = false;
          st.score += 50;
          setScore(st.score);
        } else {
          st.bot.unshift(bh);
          if (bh.x === st.orb.x && bh.y === st.orb.y) {
            st.orb = {
              x: Math.floor(Math.random() * GRID),
              y: Math.floor(Math.random() * GRID),
            };
          } else {
            st.bot.pop();
          }
        }
      }

      // Render
      const cell = canvas.width / GRID;
      ctx.fillStyle = "#060B16";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.fillStyle = "#FACC15";
      ctx.beginPath();
      ctx.arc((st.orb.x + 0.5) * cell, (st.orb.y + 0.5) * cell, cell * 0.35, 0, Math.PI * 2);
      ctx.fill();

      st.player.forEach((s, i) => {
        ctx.fillStyle = i === 0 ? "#38BDF8" : "#0284C7";
        ctx.fillRect(s.x * cell + 1, s.y * cell + 1, cell - 2, cell - 2);
      });

      if (st.botAlive) {
        st.bot.forEach((s, i) => {
          ctx.fillStyle = i === 0 ? "#A855F7" : "#7E22CE";
          ctx.fillRect(s.x * cell + 1, s.y * cell + 1, cell - 2, cell - 2);
        });
      }
    }, speedMs);

    return () => clearInterval(t);
  }, [paused, difficulty, soundVol, reportGameOver]);

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      <Badge variant="primary">Score: {score}</Badge>
      <canvas
        ref={canvasRef}
        width={440}
        height={440}
        className="w-full max-w-[440px] aspect-square rounded-2xl border border-slate-800 shadow-2xl"
      />
      <div className="grid grid-cols-3 gap-2 sm:hidden">
        <div />
        <Button size="icon" variant="secondary" onClick={() => setDir("up")}><ArrowUp className="h-5 w-5" /></Button>
        <div />
        <Button size="icon" variant="secondary" onClick={() => setDir("left")}><ArrowLeft className="h-5 w-5" /></Button>
        <Button size="icon" variant="secondary" onClick={() => setDir("down")}><ArrowDown className="h-5 w-5" /></Button>
        <Button size="icon" variant="secondary" onClick={() => setDir("right")}><ArrowRight className="h-5 w-5" /></Button>
      </div>
    </div>
  );
}
