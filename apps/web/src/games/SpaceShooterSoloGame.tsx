"use client";

import * as React from "react";
import { sfx } from "@/lib/audio/sfx";

interface Props {
  paused: boolean;
  restartKey: number;
  soundVol: number;
  reportGameOver: (res: { score: number; won: boolean; summary: string }) => void;
}

export default function SpaceShooterSoloGame({
  paused,
  restartKey,
  soundVol,
  reportGameOver,
}: Props) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const keysRef = React.useRef<Record<string, boolean>>({});
  const stateRef = React.useRef({
    x: 320,
    y: 410,
    hp: 100,
    score: 0,
    wave: 1,
    bullets: [] as { x: number; y: number }[],
    enemies: [] as { x: number; y: number; hp: number; vy: number; boss?: boolean }[],
    frame: 0,
    dead: false,
  });

  React.useEffect(() => {
    stateRef.current = {
      x: 320,
      y: 410,
      hp: 100,
      score: 0,
      wave: 1,
      bullets: [],
      enemies: [],
      frame: 0,
      dead: false,
    };
  }, [restartKey]);

  React.useEffect(() => {
    const down = (e: KeyboardEvent) => (keysRef.current[e.key.toLowerCase()] = true);
    const up = (e: KeyboardEvent) => (keysRef.current[e.key.toLowerCase()] = false);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);

  React.useEffect(() => {
    let raf = 0;
    const loop = () => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (canvas && ctx && !paused && !stateRef.current.dead) {
        const st = stateRef.current;
        const k = keysRef.current;
        st.frame++;

        if (k["a"] || k["arrowleft"]) st.x = Math.max(24, st.x - 5.5);
        if (k["d"] || k["arrowright"]) st.x = Math.min(canvas.width - 24, st.x + 5.5);
        if (k["w"] || k["arrowup"]) st.y = Math.max(60, st.y - 4.5);
        if (k["s"] || k["arrowdown"]) st.y = Math.min(canvas.height - 24, st.y + 4.5);

        if ((k[" "] || st.frame % 14 === 0) && st.frame % 9 === 0) {
          st.bullets.push({ x: st.x, y: st.y - 18 });
        }

        if (st.frame % Math.max(20, 48 - st.wave * 4) === 0) {
          const isBoss = st.score > 0 && st.score % 200 === 0;
          st.enemies.push({
            x: 30 + Math.random() * (canvas.width - 60),
            y: -20,
            hp: isBoss ? 5 : 1,
            vy: isBoss ? 1.1 : 1.8 + st.wave * 0.25,
            boss: isBoss,
          });
        }

        st.bullets.forEach((b) => (b.y -= 9));
        st.bullets = st.bullets.filter((b) => b.y > -10);

        for (let ei = st.enemies.length - 1; ei >= 0; ei--) {
          const en = st.enemies[ei];
          en.y += en.vy;
          if (Math.hypot(en.x - st.x, en.y - st.y) < 26) {
            st.hp -= 25;
            st.enemies.splice(ei, 1);
            sfx.hit(soundVol);
            if (st.hp <= 0) {
              st.dead = true;
              reportGameOver({
                score: st.score,
                won: st.score >= 300,
                summary: `Reached Wave ${st.wave} with ${st.score} pts!`,
              });
            }
            continue;
          }

          for (let bi = st.bullets.length - 1; bi >= 0; bi--) {
            const b = st.bullets[bi];
            if (Math.hypot(en.x - b.x, en.y - b.y) < (en.boss ? 28 : 18)) {
              en.hp -= 1;
              st.bullets.splice(bi, 1);
              if (en.hp <= 0) {
                st.enemies.splice(ei, 1);
                st.score += en.boss ? 100 : 20;
                st.wave = 1 + Math.floor(st.score / 200);
                sfx.coin(soundVol);
              }
              break;
            }
          }
        }
        st.enemies = st.enemies.filter((e) => e.y < canvas.height + 30);

        // Draw
        ctx.fillStyle = "#060813";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.fillStyle = "#FACC15";
        st.bullets.forEach((b) => ctx.fillRect(b.x - 2, b.y - 8, 4, 14));

        st.enemies.forEach((en) => {
          ctx.fillStyle = en.boss ? "#A855F7" : "#F43F5E";
          ctx.beginPath();
          ctx.arc(en.x, en.y, en.boss ? 24 : 14, 0, Math.PI * 2);
          ctx.fill();
        });

        // Player ship
        ctx.fillStyle = "#38BDF8";
        ctx.beginPath();
        ctx.moveTo(st.x, st.y - 18);
        ctx.lineTo(st.x - 14, st.y + 14);
        ctx.lineTo(st.x + 14, st.y + 14);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = "#E2E8F0";
        ctx.font = "bold 14px sans-serif";
        ctx.fillText(`HP: ${st.hp}  •  Wave ${st.wave}  •  Score: ${st.score}`, 16, 26);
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
        width={640}
        height={460}
        className="w-full max-w-[640px] aspect-[640/460] rounded-2xl border border-slate-800 shadow-2xl"
      />
      <p className="text-xs text-slate-400">WASD / Arrows to fly • Auto-fire or Space</p>
    </div>
  );
}
