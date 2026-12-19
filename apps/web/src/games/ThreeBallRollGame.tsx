"use client";

import * as React from "react";
import * as THREE from "three";
import { Badge } from "@/components/ui/badge";
import { sfx } from "@/lib/audio/sfx";

interface Props {
  paused: boolean;
  restartKey: number;
  soundVol: number;
  graphicsQuality: "low" | "medium" | "high" | "ultra";
  reportGameOver: (res: { score: number; won: boolean; summary: string }) => void;
}

export default function ThreeBallRollGame({
  paused,
  restartKey,
  soundVol,
  graphicsQuality,
  reportGameOver,
}: Props) {
  const mountRef = React.useRef<HTMLDivElement>(null);
  const [score, setScore] = React.useState(0);
  const pausedRef = React.useRef(paused);
  pausedRef.current = paused;
  const keysRef = React.useRef<Record<string, boolean>>({});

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
    const container = mountRef.current;
    if (!container) return;

    setScore(0);
    const width = container.clientWidth || 720;
    const height = 420;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050b14);

    const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 100);
    const renderer = new THREE.WebGLRenderer({ antialias: graphicsQuality !== "low" });
    renderer.setSize(width, height);
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.7));
    const dir = new THREE.DirectionalLight(0x22d3ee, 1.2);
    dir.position.set(5, 10, 5);
    scene.add(dir);

    // Course platform
    const platform = new THREE.Mesh(
      new THREE.BoxGeometry(8, 0.6, 36),
      new THREE.MeshStandardMaterial({ color: 0x1e293b })
    );
    platform.position.set(0, -0.3, -14);
    scene.add(platform);

    // Goal pad
    const goal = new THREE.Mesh(
      new THREE.CylinderGeometry(1.5, 1.5, 0.2, 24),
      new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669 })
    );
    goal.position.set(0, 0.05, -29);
    scene.add(goal);

    // Rotating sweeper bar
    const sweeper = new THREE.Mesh(
      new THREE.BoxGeometry(5.5, 0.5, 0.5),
      new THREE.MeshStandardMaterial({ color: 0xf43f5e })
    );
    sweeper.position.set(0, 0.35, -14);
    scene.add(sweeper);

    // Collectibles
    const stars = [-6, -12, -20, -25].map((z, i) => {
      const m = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.45),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04 })
      );
      m.position.set(i % 2 === 0 ? -1.8 : 1.8, 0.6, z);
      scene.add(m);
      return m;
    });

    // Ball
    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 24, 24),
      new THREE.MeshStandardMaterial({ color: 0x06b6d4, emissive: 0x0891b2, emissiveIntensity: 0.3 })
    );
    ball.position.set(0, 0.55, 0);
    scene.add(ball);

    let vx = 0;
    let vz = 0;
    let curScore = 0;
    let done = false;
    let raf = 0;

    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (pausedRef.current || done) {
        renderer.render(scene, camera);
        return;
      }

      const k = keysRef.current;
      if (k["w"] || k["arrowup"]) vz -= 0.012;
      if (k["s"] || k["arrowdown"]) vz += 0.012;
      if (k["a"] || k["arrowleft"]) vx -= 0.012;
      if (k["d"] || k["arrowright"]) vx += 0.012;
      vx *= 0.94;
      vz *= 0.94;

      ball.position.x += vx;
      ball.position.z += vz;
      sweeper.rotation.y += 0.035;

      // Collect stars
      for (let i = stars.length - 1; i >= 0; i--) {
        stars[i].rotation.y += 0.06;
        if (ball.position.distanceTo(stars[i].position) < 1.0) {
          curScore += 100;
          setScore(curScore);
          sfx.coin(soundVol);
          scene.remove(stars[i]);
          stars.splice(i, 1);
        }
      }

      // Fall off
      if (Math.abs(ball.position.x) > 4.2 || ball.position.z > 4.2 || ball.position.z < -32.2) {
        done = true;
        sfx.hit(soundVol);
        reportGameOver({
          score: curScore,
          won: false,
          summary: "Fell off the sky platform!",
        });
      }

      // Goal reached
      if (ball.position.distanceTo(goal.position) < 1.6) {
        done = true;
        const total = curScore + 300;
        reportGameOver({
          score: total,
          won: true,
          summary: `Reached the portal with ${total} pts!`,
        });
      }

      camera.position.set(ball.position.x * 0.6, 4.5, ball.position.z + 7.5);
      camera.lookAt(ball.position.x, 0.5, ball.position.z - 4);
      renderer.render(scene, camera);
    };
    loop();

    return () => {
      cancelAnimationFrame(raf);
      renderer.dispose();
    };
  }, [restartKey, graphicsQuality, soundVol, reportGameOver]);

  return (
    <div className="flex flex-col items-center gap-3 w-full">
      <div className="flex items-center justify-between w-full max-w-[720px]">
        <Badge variant="primary">Three.js Physics Course</Badge>
        <Badge variant="success" className="font-mono">Score: {score}</Badge>
      </div>
      <div
        ref={mountRef}
        className="w-full max-w-[720px] h-[420px] rounded-2xl overflow-hidden border border-slate-800"
      />
      <p className="text-xs text-slate-400">
        WASD / Arrow keys to roll the sphere • Collect stars & reach the green portal
      </p>
    </div>
  );
}
