"use client";

import * as React from "react";
import type { Room } from "@colyseus/sdk";
import { ArrowUp, ArrowDown, ArrowLeft, ArrowRight } from "lucide-react";
import type { SyncedRoomSnapshot } from "@/components/play/GameShell";
import { Button } from "@/components/ui/button";

interface Props {
  room: Room;
  snapshot: SyncedRoomSnapshot;
  mySessionId: string;
}

export default function SnakeArenaGame({ room, snapshot, mySessionId }: Props) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  const sendDir = React.useCallback(
    (dir: "up" | "down" | "left" | "right") => {
      if (snapshot.phase === "playing") {
        room.send("dir", { dir });
      }
    },
    [room, snapshot.phase]
  );

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === "arrowup" || k === "w") {
        e.preventDefault();
        sendDir("up");
      } else if (k === "arrowdown" || k === "s") {
        e.preventDefault();
        sendDir("down");
      } else if (k === "arrowleft" || k === "a") {
        e.preventDefault();
        sendDir("left");
      } else if (k === "arrowright" || k === "d") {
        e.preventDefault();
        sendDir("right");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [sendDir]);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const s = snapshot.rawState;
    const gridSize = Number(s.gridSize ?? 24);
    const cellPx = canvas.width / gridSize;

    // Background
    ctx.fillStyle = "#070B14";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle grid
    ctx.strokeStyle = "rgba(148, 163, 184, 0.07)";
    ctx.lineWidth = 1;
    for (let i = 0; i <= gridSize; i++) {
      ctx.beginPath();
      ctx.moveTo(i * cellPx, 0);
      ctx.lineTo(i * cellPx, canvas.height);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * cellPx);
      ctx.lineTo(canvas.width, i * cellPx);
      ctx.stroke();
    }

    // Orbs
    const orbs = s.orbs as Iterable<{ x: number; y: number }> | undefined;
    if (orbs) {
      for (const orb of orbs) {
        ctx.fillStyle = "#FACC15";
        ctx.beginPath();
        ctx.arc(
          (orb.x + 0.5) * cellPx,
          (orb.y + 0.5) * cellPx,
          cellPx * 0.34,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
    }

    // Snakes
    const snakes = s.snakes as
      | { entries?: () => Iterable<[string, { alive: boolean; color: string; segments: Iterable<{ x: number; y: number }> }]> }
      | undefined;

    if (snakes && typeof snakes.entries === "function") {
      for (const [sid, snake] of snakes.entries()) {
        if (!snake.alive) continue;
        const segs = Array.from(snake.segments ?? []);
        segs.forEach((seg, idx) => {
          ctx.fillStyle = snake.color || "#38BDF8";
          ctx.globalAlpha = idx === 0 ? 1 : 0.8;
          ctx.fillRect(
            seg.x * cellPx + 1.5,
            seg.y * cellPx + 1.5,
            cellPx - 3,
            cellPx - 3
          );
          if (idx === 0 && sid === mySessionId) {
            ctx.strokeStyle = "#FFFFFF";
            ctx.lineWidth = 2;
            ctx.strokeRect(
              seg.x * cellPx + 1.5,
              seg.y * cellPx + 1.5,
              cellPx - 3,
              cellPx - 3
            );
          }
        });
        ctx.globalAlpha = 1;
      }
    }
  }, [snapshot, mySessionId]);

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      <canvas
        ref={canvasRef}
        width={480}
        height={480}
        className="w-full max-w-[460px] aspect-square rounded-2xl border border-slate-800 shadow-2xl"
      />

      {/* Mobile Touch D-Pad */}
      <div className="grid grid-cols-3 gap-2 sm:hidden">
        <div />
        <Button size="icon" variant="secondary" onClick={() => sendDir("up")} aria-label="Up">
          <ArrowUp className="h-5 w-5" />
        </Button>
        <div />
        <Button size="icon" variant="secondary" onClick={() => sendDir("left")} aria-label="Left">
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <Button size="icon" variant="secondary" onClick={() => sendDir("down")} aria-label="Down">
          <ArrowDown className="h-5 w-5" />
        </Button>
        <Button size="icon" variant="secondary" onClick={() => sendDir("right")} aria-label="Right">
          <ArrowRight className="h-5 w-5" />
        </Button>
      </div>
    </div>
  );
}
