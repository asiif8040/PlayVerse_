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

export default function ThreeDrivingGame({
  paused,
  restartKey,
  soundVol,
  graphicsQuality,
  reportGameOver,
}: Props) {
  const mountRef = React.useRef<HTMLDivElement>(null);
  const [hud, setHud] = React.useState({ speedKmh: 0, distance: 0, hoodCam: false });
  const pausedRef = React.useRef(paused);
  pausedRef.current = paused;

  const keysRef = React.useRef<Record<string, boolean>>({});
  const hoodRef = React.useRef(false);

  React.useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      keysRef.current[k] = true;
      if (k === "c") {
        hoodRef.current = !hoodRef.current;
        setHud((h) => ({ ...h, hoodCam: hoodRef.current }));
      }
    };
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

    const width = container.clientWidth || 720;
    const height = 420;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x090717);
    scene.fog = new THREE.FogExp2(0x090717, 0.018);

    const camera = new THREE.PerspectiveCamera(65, width / height, 0.1, 140);
    const renderer = new THREE.WebGLRenderer({ antialias: graphicsQuality !== "low" });
    renderer.setSize(width, height);
    renderer.setPixelRatio(graphicsQuality === "low" ? 1 : 1.5);
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.7));
    const sun = new THREE.DirectionalLight(0xc4b5fd, 1.3);
    sun.position.set(8, 14, 6);
    scene.add(sun);

    // Highway
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 220),
      new THREE.MeshStandardMaterial({ color: 0x111827 })
    );
    road.rotation.x = -Math.PI / 2;
    road.position.z = -90;
    scene.add(road);

    // Car
    const car = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(1.7, 0.65, 3.4),
      new THREE.MeshStandardMaterial({ color: 0x8b5cf6, metalness: 0.4, roughness: 0.3 })
    );
    body.position.y = 0.55;
    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.5, 1.7),
      new THREE.MeshStandardMaterial({ color: 0x0f172a })
    );
    cabin.position.set(0, 1.05, 0.1);
    car.add(body, cabin);
    scene.add(car);

    const traffic: THREE.Mesh[] = [];
    const tGeo = new THREE.BoxGeometry(1.7, 0.9, 3.2);
    const tMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e });

    let vel = 0;
    let dist = 0;
    let frame = 0;
    let dead = false;
    let raf = 0;

    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (pausedRef.current || dead) {
        renderer.render(scene, camera);
        return;
      }

      frame++;
      const k = keysRef.current;
      if (k["w"] || k["arrowup"]) vel = Math.min(0.85, vel + 0.015);
      else if (k["s"] || k["arrowdown"]) vel = Math.max(-0.25, vel - 0.025);
      else vel *= 0.985;

      if (k["a"] || k["arrowleft"]) car.position.x = Math.max(-5.5, car.position.x - 0.12);
      if (k["d"] || k["arrowright"]) car.position.x = Math.min(5.5, car.position.x + 0.12);

      dist += Math.max(0, vel * 2.5);
      if (frame % 8 === 0) {
        setHud({
          speedKmh: Math.round(Math.abs(vel) * 220),
          distance: Math.round(dist),
          hoodCam: hoodRef.current,
        });
      }

      if (frame % 45 === 0 && vel > 0.1) {
        const t = new THREE.Mesh(tGeo, tMat);
        t.position.set((Math.random() - 0.5) * 10, 0.5, -100);
        scene.add(t);
        traffic.push(t);
      }

      for (let i = traffic.length - 1; i >= 0; i--) {
        const t = traffic[i];
        t.position.z += vel + 0.18;
        if (
          Math.abs(t.position.z - car.position.z) < 2.8 &&
          Math.abs(t.position.x - car.position.x) < 1.5
        ) {
          dead = true;
          sfx.hit(soundVol);
          reportGameOver({
            score: Math.round(dist),
            won: dist >= 500,
            summary: `Drove ${Math.round(dist)}m before collision!`,
          });
        }
        if (t.position.z > 12) {
          scene.remove(t);
          traffic.splice(i, 1);
        }
      }

      if (hoodRef.current) {
        camera.position.set(car.position.x, 1.45, -0.5);
        camera.lookAt(car.position.x, 1.1, -20);
      } else {
        camera.position.set(car.position.x * 0.7, 3.6, 6.8);
        camera.lookAt(car.position.x, 0.8, -8);
      }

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
        <div className="flex gap-2">
          <Badge variant="primary" className="font-mono">{hud.speedKmh} km/h</Badge>
          <Badge variant="secondary" className="font-mono">{hud.distance} m</Badge>
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            hoodRef.current = !hoodRef.current;
            setHud((h) => ({ ...h, hoodCam: hoodRef.current }));
          }}
        >
          {hud.hoodCam ? "Hood Cam" : "Chase Cam"}
        </Button>
      </div>
      <div
        ref={mountRef}
        className="w-full max-w-[720px] h-[420px] rounded-2xl overflow-hidden border border-slate-800"
      />
      <p className="text-xs text-slate-400">
        W/↑ Accelerate • S/↓ Brake & Reverse • A/D or ←/→ Steer • C Switch Camera
      </p>
    </div>
  );
}
