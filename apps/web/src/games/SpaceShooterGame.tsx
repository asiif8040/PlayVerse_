"use client";

import * as React from "react";
import type { Room } from "@colyseus/sdk";
import type { SyncedRoomSnapshot } from "@/components/play/GameShell";

interface Props {
  room: Room;
  snapshot: SyncedRoomSnapshot;
  mySessionId: string;
}

export default function SpaceShooterGame({ room, snapshot, mySessionId }: Props) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const inputRef = React.useRef({
    up: false,
    down: false,
    left: false,
    right: false,
    angle: 0,
    shoot: false,
  });

  React.useEffect(() => {
    const setKey = (key: string, val: boolean) => {
      const k = key.toLowerCase();
      if (k === "w" || k === "arrowup") inputRef.current.up = val;
      if (k === "s" || k === "arrowdown") inputRef.current.down = val;
      if (k === "a" || k === "arrowleft") inputRef.current.left = val;
      if (k === "d" || k === "arrowright") inputRef.current.right = val;
      if (k === " ") inputRef.current.shoot = val;
    };

    const onDown = (e: KeyboardEvent) => setKey(e.key, true);
    const onUp = (e: KeyboardEvent) => setKey(e.key, false);
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);

    const interval = setInterval(() => {
      if (snapshot.phase === "playing") {
        room.send("input", inputRef.current);
      }
    }, 33);

    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
      clearInterval(interval);
    };
  }, [room, snapshot.phase]);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const s = snapshot.rawState;
    ctx.fillStyle = "#060813";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Bullets
    const bullets = s.bullets as Iterable<{ x: number; y: number }> | undefined;
    if (bullets) {
      ctx.fillStyle = "#FACC15";
      for (const b of bullets) {
        ctx.beginPath();
        ctx.arc(b.x, b.y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Ships
    const ships = s.ships as
      | { entries?: () => Iterable<[string, { x: number; y: number; angle: number; hp: number; alive: boolean; color: string }]> }
      | undefined;
    if (ships && typeof ships.entries === "function") {
      for (const [sid, ship] of ships.entries()) {
        if (!ship.alive) continue;
        ctx.save();
        ctx.translate(ship.x, ship.y);
        ctx.rotate(ship.angle);
        ctx.fillStyle = ship.color || "#38BDF8";
        ctx.beginPath();
        ctx.moveTo(18, 0);
        ctx.lineTo(-14, -12);
        ctx.lineTo(-8, 0);
        ctx.lineTo(-14, 12);
        ctx.closePath();
        ctx.fill();
        if (sid === mySessionId) {
          ctx.strokeStyle = "#FFFFFF";
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        ctx.restore();

        // HP bar
        ctx.fillStyle = "#1E293B";
        ctx.fillRect(ship.x - 18, ship.y - 26, 36, 4);
        ctx.fillStyle = "#10B981";
        ctx.fillRect(ship.x - 18, ship.y - 26, (36 * ship.hp) / 100, 4);
      }
    }
  }, [snapshot, mySessionId]);

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const my = ((e.clientY - rect.top) / rect.height) * canvas.height;
    const ships = snapshot.rawState.ships as { get?: (id: string) => { x: number; y: number } } | undefined;
    const me = ships?.get?.(mySessionId);
    if (me) {
      inputRef.current.angle = Math.atan2(my - me.y, mx - me.x);
    }
  };

  return (
    <div className="flex flex-col items-center gap-3 w-full">
      <canvas
        ref={canvasRef}
        width={800}
        height={520}
        onMouseMove={handleMouseMove}
        onMouseDown={() => (inputRef.current.shoot = true)}
        onMouseUp={() => (inputRef.current.shoot = false)}
        className="w-full max-w-[760px] aspect-[800/520] rounded-2xl border border-slate-800 shadow-2xl cursor-crosshair"
      />
      <p className="text-xs text-slate-400">
        WASD / Arrows to fly • Mouse to aim • Click or Space to fire
      </p>
    </div>
  );
}
