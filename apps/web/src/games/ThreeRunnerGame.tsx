"use client";

import * as React from "react";
import * as THREE from "three";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { sfx } from "@/lib/audio/sfx";

interface Props {
  paused: boolean;
  restartKey: number;
  soundVol: number;
  graphicsQuality: "low" | "medium" | "high" | "ultra";
  reportGameOver: (res: { score: number; won: boolean; summary: string }) => void;
}

const LANES = [-2.4, 0, 2.4];

export default function ThreeRunnerGame({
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

  const ctrlRef = React.useRef({
    lane: 1,
    vy: 0,
    y: 0.6,
    sliding: 0,
  });

  const moveLane = (delta: number) => {
    ctrlRef.current.lane = Math.max(0, Math.min(2, ctrlRef.current.lane + delta));
    sfx.click(soundVol);
  };
  const jump = () => {
    if (ctrlRef.current.y <= 0.65) {
      ctrlRef.current.vy = 0.22;
      ctrlRef.current.sliding = 0;
      sfx.jump(soundVol);
    }
  };
  const slide = () => {
    if (ctrlRef.current.y <= 0.65) {
      ctrlRef.current.sliding = 28;
      sfx.move(soundVol);
    }
  };

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === "a" || k === "arrowleft") moveLane(-1);
      if (k === "d" || k === "arrowright") moveLane(1);
      if (k === "w" || k === "arrowup" || k === " ") {
        e.preventDefault();
        jump();
      }
      if (k === "s" || k === "arrowdown") slide();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  React.useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    ctrlRef.current = { lane: 1, vy: 0, y: 0.6, sliding: 0 };
    setScore(0);

    const width = container.clientWidth || 720;
    const height = 420;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x060914);
    scene.fog = new THREE.FogExp2(0x060914, 0.025);

    const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 100);
    camera.position.set(0, 3.6, 7.2);
    camera.lookAt(0, 1, -6);

    const renderer = new THREE.WebGLRenderer({ antialias: graphicsQuality !== "low" });
    renderer.setSize(width, height);
    renderer.setPixelRatio(
      graphicsQuality === "low" ? 1 : graphicsQuality === "medium" ? 1.5 : Math.min(2, window.devicePixelRatio)
    );
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const ambient = new THREE.AmbientLight(0xffffff, 0.65);
    const dir = new THREE.DirectionalLight(0x38bdf8, 1.2);
    dir.position.set(5, 10, 5);
    scene.add(ambient, dir);

    // Track
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(9, 140),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8 })
    );
    road.rotation.x = -Math.PI / 2;
    road.position.z = -55;
    scene.add(road);

    // Lane lines
    for (const lx of [-1.2, 1.2]) {
      const line = new THREE.Mesh(
        new THREE.PlaneGeometry(0.1, 140),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
      );
      line.rotation.x = -Math.PI / 2;
      line.position.set(lx, 0.01, -55);
      scene.add(line);
    }

    // Player Cube
    const player = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 1.2, 1.1),
      new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x1d4ed8, emissiveIntensity: 0.4 })
    );
    player.position.set(0, 0.6, 0);
    scene.add(player);

    const obstacles: { mesh: THREE.Mesh; type: "low" | "high" | "orb" }[] = [];
    const obsGeoLow = new THREE.BoxGeometry(1.6, 1.1, 1.0);
    const obsMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0x9f1239 });
    const orbGeo = new THREE.SphereGeometry(0.45, 12, 12);
    const orbMat = new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4 });

    let frame = 0;
    let curScore = 0;
    let dead = false;
    let raf = 0;

    const animate = () => {
      raf = requestAnimationFrame(animate);
      if (pausedRef.current || dead) {
        renderer.render(scene, camera);
        return;
      }

      frame++;
      const speed = 0.28 + Math.min(0.28, frame * 0.00015);
      curScore += 1;
      if (frame % 6 === 0) setScore(curScore);

      // Smooth lane & jump physics
      const targetX = LANES[ctrlRef.current.lane];
      player.position.x += (targetX - player.position.x) * 0.22;

      ctrlRef.current.y += ctrlRef.current.vy;
      ctrlRef.current.vy -= 0.012;
      if (ctrlRef.current.y <= 0.6) {
        ctrlRef.current.y = 0.6;
        ctrlRef.current.vy = 0;
      }

      if (ctrlRef.current.sliding > 0) {
        ctrlRef.current.sliding--;
        player.scale.y = 0.5;
        player.position.y = 0.3;
      } else {
        player.scale.y = 1;
        player.position.y = ctrlRef.current.y;
      }

      // Spawn obstacles & orbs
      if (frame % 36 === 0) {
        const laneIdx = Math.floor(Math.random() * 3);
        const r = Math.random();
        if (r < 0.35) {
          const mesh = new THREE.Mesh(orbGeo, orbMat);
          mesh.position.set(LANES[laneIdx], 0.9, -65);
          scene.add(mesh);
          obstacles.push({ mesh, type: "orb" });
        } else {
          const mesh = new THREE.Mesh(obsGeoLow, obsMat);
          mesh.position.set(LANES[laneIdx], 0.55, -65);
          scene.add(mesh);
          obstacles.push({ mesh, type: "low" });
        }
      }

      for (let i = obstacles.length - 1; i >= 0; i--) {
        const o = obstacles[i];
        o.mesh.position.z += speed;
        if (o.type === "orb") o.mesh.rotation.y += 0.08;

        const dz = Math.abs(o.mesh.position.z - player.position.z);
        const dx = Math.abs(o.mesh.position.x - player.position.x);
        const dy = Math.abs(o.mesh.position.y - player.position.y);

        if (dz < 0.9 && dx < 0.9 && dy < 0.9) {
          if (o.type === "orb") {
            curScore += 50;
            setScore(curScore);
            sfx.coin(soundVol);
            scene.remove(o.mesh);
            obstacles.splice(i, 1);
            continue;
          } else {
            dead = true;
            sfx.hit(soundVol);
            reportGameOver({
              score: curScore,
              won: curScore >= 400,
              summary: `Ran ${curScore}m on Neon Stride 3D!`,
            });
          }
        }

        if (o.mesh.position.z > 8) {
          scene.remove(o.mesh);
          obstacles.splice(i, 1);
        }
      }

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      renderer.dispose();
    };
  }, [restartKey, graphicsQuality, soundVol, reportGameOver]);

  return (
    <div className="flex flex-col items-center gap-3 w-full">
      <div className="flex items-center justify-between w-full max-w-[720px]">
        <Badge variant="primary">Three.js WebGL</Badge>
        <Badge variant="success" className="font-mono">Score: {score}</Badge>
      </div>
      <div
        ref={mountRef}
        className="w-full max-w-[720px] h-[420px] rounded-2xl overflow-hidden border border-slate-800"
      />
      <div className="flex gap-2 sm:hidden">
        <Button size="sm" variant="secondary" onClick={() => moveLane(-1)}>← Left</Button>
        <Button size="sm" variant="primary" onClick={jump}>Jump</Button>
        <Button size="sm" variant="secondary" onClick={slide}>Slide</Button>
        <Button size="sm" variant="secondary" onClick={() => moveLane(1)}>Right →</Button>
      </div>
      <p className="hidden sm:block text-xs text-slate-400">
        A/D or ←/→ to switch lanes • W/Space/↑ to Jump • S/↓ to Slide
      </p>
    </div>
  );
}
