"use client";

import * as React from "react";
import { sfx } from "@/lib/audio/sfx";

interface Props {
  paused: boolean;
  restartKey: number;
  soundVol: number;
  reportGameOver: (res: { score: number; won: boolean; summary: string }) => void;
}

export default function SkyGlideGame({ paused, restartKey, soundVol, reportGameOver }: Props) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const stateRef = React.useRef({
    y: 220,
    vy: 0,
    score: 0,
    pipes: [] as { x: number; gapY: number; passed: boolean }[],
    frame: 0,
    dead: false,
  });

  const boost = React.useCallback(() => {
    if (paused || stateRef.current.dead) return;
    stateRef.current.vy = -6.8;
    sfx.jump(soundVol);
  }, [paused, soundVol]);

  React.useEffect(() => {
    stateRef.current = {
      y: 220,
      vy: 0,
      score: 0,
      pipes: [{ x: 480, gapY: 200, passed: false }],
      frame: 0,
      dead: false,
    };
  }, [restartKey]);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === " " || e.key === "ArrowUp" || e.key.toLowerCase() === "w") {
        e.preventDefault();
        boost();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [boost]);

  React.useEffect(() => {
    let raf = 0;
    const loop = () => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (canvas && ctx && !paused && !stateRef.current.dead) {
        const st = stateRef.current;
        st.frame++;
        st.vy += 0.34;
        st.y += st.vy;

        const speed = 2.6 + Math.min(2.2, st.score * 0.06);
        if (st.frame % 95 === 0) {
          st.pipes.push({
            x: canvas.width + 20,
            gapY: 95 + Math.random() * (canvas.height - 190),
            passed: false,
          });
        }

        for (const p of st.pipes) {
          p.x -= speed;
          if (!p.passed && p.x + 26 < 100) {
            p.passed = true;
            st.score += 1;
            sfx.coin(soundVol);
          }
          // Collision
          const gapH = 132;
          if (100 + 14 > p.x && 100 - 14 < p.x + 52) {
            if (st.y - 14 < p.gapY - gapH / 2 || st.y + 14 > p.gapY + gapH / 2) {
              st.dead = true;
              reportGameOver({
                score: st.score * 20,
                won: st.score >= 10,
                summary: `Threaded ${st.score} cyber-gates!`,
              });
            }
          }
        }
        st.pipes = st.pipes.filter((p) => p.x > -70);

        if (st.y < 14 || st.y > canvas.height - 14) {
          st.dead = true;
          reportGameOver({
            score: st.score * 20,
            won: st.score >= 10,
            summary: `Threaded ${st.score} cyber-gates!`,
          });
        }

        // Draw
        ctx.fillStyle = "#060B16";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        for (const p of st.pipes) {
          const gapH = 132;
          ctx.fillStyle = "#10B981";
          ctx.fillRect(p.x, 0, 52, p.gapY - gapH / 2);
          ctx.fillRect(p.x, p.gapY + gapH / 2, 52, canvas.height);
        }

        // Glider
        ctx.fillStyle = "#38BDF8";
        ctx.beginPath();
        ctx.moveTo(116, st.y);
        ctx.lineTo(86, st.y - 12);
        ctx.lineTo(92, st.y);
        ctx.lineTo(86, st.y + 12);
        ctx.closePath();
        ctx.fill();

        // Score HUD
        ctx.fillStyle = "#FFFFFF";
        ctx.font = "bold 24px sans-serif";
        ctx.fillText(String(st.score), 20, 38);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [paused, soundVol, reportGameOver]);

  return (
    <div className="flex flex-col items-center gap-3 w-full">
      <canvas
        ref={canvasRef}
        width={480}
        height={440}
        onClick={boost}
        onTouchStart={(e) => {
          e.preventDefault();
          boost();
        }}
        className="w-full max-w-[480px] aspect-[480/440] rounded-2xl border border-slate-800 shadow-2xl cursor-pointer touch-none"
      />
      <p className="text-xs text-slate-400">Tap, Click, or press Space / ↑ to boost</p>
    </div>
  );
}
