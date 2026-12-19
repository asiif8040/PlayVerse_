"use client";

import * as React from "react";
import * as THREE from "three";
import { Camera, Wrench } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { LevelSelectMap } from "@/components/play/LevelSelectMap";
import { VehicleGarageModal } from "@/components/play/VehicleGarageModal";
import { PARKING_CHALLENGES } from "@/engine3d/levels";
import { VEHICLE_CATALOG, getVehicleById } from "@/engine3d/vehicles";
import {
  buildJungleTree,
  buildRealisticVehicle,
  buildTrafficCone,
} from "@/engine3d/models";
import { getParkingLotTexture } from "@/engine3d/textures";
import { useProgressionStore } from "@/stores/useProgressionStore";
import { sfx } from "@/lib/audio/sfx";
import { cn } from "@/lib/utils";

interface Props {
  paused: boolean;
  restartKey: number;
  soundVol: number;
  graphicsQuality: "low" | "medium" | "high" | "ultra";
  reportGameOver: (res: { score: number; won: boolean; summary: string }) => void;
}

type Gear = "P" | "R" | "N" | "D";
type CamMode = "chase" | "top" | "rear";

export default function ParkingMasterGame({
  paused,
  restartKey,
  soundVol,
  graphicsQuality,
  reportGameOver,
}: Props) {
  const { garage, completeLevel } = useProgressionStore();
  const [selectedLevel, setSelectedLevel] = React.useState(1);
  const [garageOpen, setGarageOpen] = React.useState(false);
  const [gear, setGear] = React.useState<Gear>("D");
  const [camMode, setCamMode] = React.useState<CamMode>("chase");
  const [hud, setHud] = React.useState({
    timeLeft: 60,
    collisions: 0,
    sensor: "safe" as "safe" | "warn" | "danger",
    parkedPct: 0,
  });

  const challenge = PARKING_CHALLENGES[selectedLevel - 1] ?? PARKING_CHALLENGES[0];
  const spec = getVehicleById(garage.selectedCarId);

  const mountRef = React.useRef<HTMLDivElement>(null);
  const pausedRef = React.useRef(paused || garageOpen);
  pausedRef.current = paused || garageOpen;
  const gearRef = React.useRef<Gear>(gear);
  gearRef.current = gear;
  const camRef = React.useRef<CamMode>(camMode);
  camRef.current = camMode;
  const keysRef = React.useRef<Record<string, boolean>>({});
  const touchCtrl = React.useRef({ gas: false, brake: false, steer: 0 });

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

    setGear("D");
    const w = container.clientWidth || 760;
    const h = 420;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f172a);

    const camera = new THREE.PerspectiveCamera(58, w / h, 0.1, 120);
    const renderer = new THREE.WebGLRenderer({ antialias: graphicsQuality !== "low" });
    renderer.setSize(w, h);
    renderer.setPixelRatio(graphicsQuality === "low" ? 1 : 1.5);
    renderer.shadowMap.enabled = graphicsQuality !== "low";
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.85));
    const sun = new THREE.DirectionalLight(0xfef08a, 1.25);
    sun.position.set(12, 20, 10);
    sun.castShadow = graphicsQuality !== "low";
    scene.add(sun);

    // Parking Lot Asphalt
    const lotTex = getParkingLotTexture();
    const lot = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 44),
      new THREE.MeshStandardMaterial({ map: lotTex, roughness: 0.85 })
    );
    lot.rotation.x = -Math.PI / 2;
    lot.position.set(0, 0, -8);
    lot.receiveShadow = true;
    scene.add(lot);

    // Sidewalk Curb + Planter Trees
    const curb = new THREE.Mesh(
      new THREE.BoxGeometry(40, 0.25, 4),
      new THREE.MeshStandardMaterial({ color: 0x64748b })
    );
    curb.position.set(0, 0.12, -20);
    scene.add(curb);

    for (const tx of [-12, -4, 4, 12]) {
      const tree = buildJungleTree(0.85);
      tree.position.set(tx, 0.25, -20.5);
      scene.add(tree);
    }

    // Yellow Target Parking Bay
    const bayGroup = new THREE.Group();
    bayGroup.position.set(challenge.bayX, 0.02, challenge.bayZ);
    bayGroup.rotation.y = challenge.bayRotY;
    const bayMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    const bayW = 2.6;
    const bayL = 4.9;
    const leftLine = new THREE.Mesh(new THREE.PlaneGeometry(0.14, bayL), bayMat);
    leftLine.rotation.x = -Math.PI / 2;
    leftLine.position.x = -bayW / 2;
    const rightLine = leftLine.clone();
    rightLine.position.x = bayW / 2;
    const backLine = new THREE.Mesh(new THREE.PlaneGeometry(bayW, 0.14), bayMat);
    backLine.rotation.x = -Math.PI / 2;
    backLine.position.z = -bayL / 2;
    const bayFill = new THREE.Mesh(
      new THREE.PlaneGeometry(bayW - 0.2, bayL - 0.2),
      new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.2 })
    );
    bayFill.rotation.x = -Math.PI / 2;
    bayGroup.add(leftLine, rightLine, backLine, bayFill);
    scene.add(bayGroup);

    // Cones & Parked Cars (Colliders)
    const colliders: { x: number; z: number; r: number }[] = [];
    for (const [cx, cz] of challenge.cones) {
      const cone = buildTrafficCone();
      cone.position.set(cx, 0, cz);
      scene.add(cone);
      colliders.push({ x: cx, z: cz, r: 0.45 });
    }

    challenge.parkedCars.forEach(([px, pz, rot], idx) => {
      const pSpec = VEHICLE_CATALOG[(idx + 2) % VEHICLE_CATALOG.length];
      const { group } = buildRealisticVehicle({ spec: pSpec, spoilerStyle: "none" });
      group.position.set(px, 0, pz);
      group.rotation.y = rot;
      scene.add(group);
      colliders.push({ x: px, z: pz, r: 1.5 });
    });

    // Player Car
    const { group: playerCar, wheels } = buildRealisticVehicle({
      spec,
      paintColor: garage.paintColor,
      spoilerStyle: garage.spoilerStyle,
      wheelStyle: garage.wheelStyle,
    });
    playerCar.position.set(0, 0, 2);
    scene.add(playerCar);

    let speed = 0;
    let collisions = 0;
    let hitCooldown = 0;
    let timeLeft = challenge.timeLimitSec;
    let frame = 0;
    let done = false;
    let raf = 0;

    const timerInt = setInterval(() => {
      if (pausedRef.current || done) return;
      timeLeft = Math.max(0, timeLeft - 1);
      if (timeLeft <= 0) {
        done = true;
        reportGameOver({
          score: 50,
          won: false,
          summary: "Time expired before parking!",
        });
      }
    }, 1000);

    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (pausedRef.current || done) {
        renderer.render(scene, camera);
        return;
      }

      frame++;
      if (hitCooldown > 0) hitCooldown--;
      const k = keysRef.current;
      const gas = k["w"] || k["arrowup"] || touchCtrl.current.gas;
      const brake = k["s"] || k["arrowdown"] || touchCtrl.current.brake;
      const steerL = k["a"] || k["arrowleft"] || touchCtrl.current.steer < 0;
      const steerR = k["d"] || k["arrowright"] || touchCtrl.current.steer > 0;

      const g = gearRef.current;
      if (g === "P" || g === "N") {
        speed *= 0.85;
      } else if (g === "D") {
        if (gas) speed = Math.min(0.18, speed + 0.008);
        else if (brake) speed = Math.max(0, speed - 0.015);
        else speed *= 0.96;
      } else if (g === "R") {
        if (gas) speed = Math.max(-0.14, speed - 0.007);
        else if (brake) speed = Math.min(0, speed + 0.015);
        else speed *= 0.96;
      }

      if (Math.abs(speed) > 0.005) {
        const dirSign = speed >= 0 ? 1 : -1;
        if (steerL) playerCar.rotation.y += 0.032 * dirSign;
        if (steerR) playerCar.rotation.y -= 0.032 * dirSign;
      }

      playerCar.position.x -= Math.sin(playerCar.rotation.y) * speed;
      playerCar.position.z -= Math.cos(playerCar.rotation.y) * speed;
      wheels.forEach((wh) => (wh.rotation.x -= speed * 1.4));

      // Proximity & Collision Check
      let minDist = 99;
      for (const col of colliders) {
        const d = Math.hypot(playerCar.position.x - col.x, playerCar.position.z - col.z) - col.r;
        minDist = Math.min(minDist, d);
        if (d < 0.7 && hitCooldown === 0) {
          collisions += 1;
          hitCooldown = 45;
          speed = -speed * 0.5;
          sfx.hit(soundVol);
        }
      }

      // Check Parked Success
      const distToBay = Math.hypot(
        playerCar.position.x - challenge.bayX,
        playerCar.position.z - challenge.bayZ
      );
      const parkedPct = Math.max(0, Math.min(100, Math.round((1 - distToBay / 6) * 100)));

      if (distToBay < 1.05 && Math.abs(speed) < 0.025 && !done) {
        done = true;
        const stars = collisions === 0 ? 3 : collisions === 1 ? 2 : 1;
        const score = Math.max(100, 600 + timeLeft * 10 - collisions * 150);
        completeLevel("parking-master-3d", challenge.level, stars);
        reportGameOver({
          score,
          won: true,
          summary: `Parked with ${collisions} collisions (${stars}★)!`,
        });
      }

      if (frame % 6 === 0) {
        setHud({
          timeLeft,
          collisions,
          sensor: minDist < 1.2 ? "danger" : minDist < 2.6 ? "warn" : "safe",
          parkedPct,
        });
      }

      if (camRef.current === "top") {
        camera.position.set(playerCar.position.x, 16, playerCar.position.z + 2);
        camera.lookAt(playerCar.position.x, 0, playerCar.position.z);
      } else if (camRef.current === "rear") {
        camera.position.set(playerCar.position.x, 2.2, playerCar.position.z - 4.5);
        camera.lookAt(playerCar.position.x, 0.5, playerCar.position.z + 4);
      } else {
        camera.position.set(
          playerCar.position.x + Math.sin(playerCar.rotation.y) * 6.5,
          3.8,
          playerCar.position.z + Math.cos(playerCar.rotation.y) * 6.5
        );
        camera.lookAt(playerCar.position.x, 0.6, playerCar.position.z);
      }

      renderer.render(scene, camera);
    };
    loop();

    return () => {
      clearInterval(timerInt);
      cancelAnimationFrame(raf);
      renderer.dispose();
    };
  }, [restartKey, challenge, spec, garage, graphicsQuality, soundVol, completeLevel, reportGameOver]);

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-2 w-full">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="primary">Lv.{challenge.level}: {challenge.name}</Badge>
          <Badge
            variant={
              hud.sensor === "danger" ? "danger" : hud.sensor === "warn" ? "warning" : "success"
            }
          >
            Sensor: {hud.sensor.toUpperCase()}
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="default" className="font-mono">{hud.timeLeft}s</Badge>
          <Badge variant="danger">Hits: {hud.collisions}</Badge>
          <Button
            size="sm"
            variant="secondary"
            onClick={() =>
              setCamMode((m) => (m === "chase" ? "top" : m === "top" ? "rear" : "chase"))
            }
          >
            <Camera className="h-3.5 w-3.5" />
            Cam: {camMode}
          </Button>
          <Button size="sm" variant="outline" onClick={() => setGarageOpen(true)}>
            <Wrench className="h-3.5 w-3.5" />
            Car
          </Button>
        </div>
      </div>

      <div className="relative w-full">
        <div
          ref={mountRef}
          className="w-full h-[420px] rounded-2xl overflow-hidden border border-slate-800"
        />

        {/* P/R/N/D Shifter Overlay */}
        <div className="absolute right-3 top-3 flex flex-col gap-1 rounded-xl border border-slate-700 bg-slate-950/85 p-1.5 backdrop-blur-md">
          {(["P", "R", "N", "D"] as const).map((g) => (
            <button
              key={g}
              onClick={() => setGear(g)}
              className={cn(
                "h-8 w-8 rounded-lg text-xs font-bold cursor-pointer transition-colors",
                gear === g
                  ? g === "R"
                    ? "bg-rose-500 text-white"
                    : "bg-emerald-500 text-slate-950"
                  : "text-slate-400 hover:bg-slate-800"
              )}
            >
              {g}
            </button>
          ))}
        </div>

        {/* Touch Controls Overlay */}
        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between pointer-events-none">
          <div className="flex gap-2 pointer-events-auto">
            <Button
              size="sm"
              variant="secondary"
              onMouseDown={() => (touchCtrl.current.steer = -1)}
              onMouseUp={() => (touchCtrl.current.steer = 0)}
              onTouchStart={() => (touchCtrl.current.steer = -1)}
              onTouchEnd={() => (touchCtrl.current.steer = 0)}
            >
              ⟲ Left
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onMouseDown={() => (touchCtrl.current.steer = 1)}
              onMouseUp={() => (touchCtrl.current.steer = 0)}
              onTouchStart={() => (touchCtrl.current.steer = 1)}
              onTouchEnd={() => (touchCtrl.current.steer = 0)}
            >
              Right ⟳
            </Button>
          </div>
          <div className="flex gap-2 pointer-events-auto">
            <Button
              size="sm"
              variant="danger"
              onMouseDown={() => (touchCtrl.current.brake = true)}
              onMouseUp={() => (touchCtrl.current.brake = false)}
              onTouchStart={() => (touchCtrl.current.brake = true)}
              onTouchEnd={() => (touchCtrl.current.brake = false)}
            >
              Brake
            </Button>
            <Button
              size="sm"
              variant="primary"
              onMouseDown={() => (touchCtrl.current.gas = true)}
              onMouseUp={() => (touchCtrl.current.gas = false)}
              onTouchStart={() => (touchCtrl.current.gas = true)}
              onTouchEnd={() => (touchCtrl.current.gas = false)}
            >
              Gas
            </Button>
          </div>
        </div>
      </div>

      <LevelSelectMap
        gameId="parking-master-3d"
        levels={PARKING_CHALLENGES.map((c) => ({
          level: c.level,
          name: c.name,
          subtitle: c.environment,
        }))}
        selectedLevel={selectedLevel}
        onSelectLevel={setSelectedLevel}
      />

      <VehicleGarageModal open={garageOpen} onClose={() => setGarageOpen(false)} />
    </div>
  );
}
