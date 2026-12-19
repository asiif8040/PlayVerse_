"use client";

import * as React from "react";
import * as THREE from "three";
import { Wrench, Camera } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { LevelSelectMap } from "@/components/play/LevelSelectMap";
import { VehicleGarageModal } from "@/components/play/VehicleGarageModal";
import { HORIZON_EVENTS } from "@/engine3d/levels";
import { VEHICLE_CATALOG, getVehicleById } from "@/engine3d/vehicles";
import { buildJungleTree, buildRealisticVehicle } from "@/engine3d/models";
import { getAsphaltTexture, getGrassTexture } from "@/engine3d/textures";
import { useProgressionStore } from "@/stores/useProgressionStore";
import { sfx } from "@/lib/audio/sfx";

interface Props {
  paused: boolean;
  restartKey: number;
  soundVol: number;
  graphicsQuality: "low" | "medium" | "high" | "ultra";
  reportGameOver: (res: { score: number; won: boolean; summary: string }) => void;
}

export default function HorizonDriveGame({
  paused,
  restartKey,
  soundVol,
  graphicsQuality,
  reportGameOver,
}: Props) {
  const { garage, completeLevel } = useProgressionStore();
  const [selectedLevel, setSelectedLevel] = React.useState(1);
  const [garageOpen, setGarageOpen] = React.useState(false);
  const [cockpitCam, setCockpitCam] = React.useState(false);
  const [hud, setHud] = React.useState({ speedKmh: 0, gear: "N", rpm: 0, distance: 0 });

  const event = HORIZON_EVENTS[selectedLevel - 1] ?? HORIZON_EVENTS[0];
  const spec = getVehicleById(garage.selectedCarId);

  const mountRef = React.useRef<HTMLDivElement>(null);
  const pausedRef = React.useRef(paused || garageOpen);
  pausedRef.current = paused || garageOpen;
  const cockpitRef = React.useRef(cockpitCam);
  cockpitRef.current = cockpitCam;
  const keysRef = React.useRef<Record<string, boolean>>({});

  React.useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      keysRef.current[k] = true;
      if (k === "c") setCockpitCam((v) => !v);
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

    const w = container.clientWidth || 760;
    const h = 420;
    const scene = new THREE.Scene();

    const envSky =
      event.weather === "night"
        ? 0x050816
        : event.weather === "sunset"
        ? 0x451a03
        : event.environment === "Snow Pass"
        ? 0x475569
        : event.environment === "Desert Highway"
        ? 0x78350f
        : 0x0c192c;

    scene.background = new THREE.Color(envSky);
    scene.fog = new THREE.FogExp2(envSky, event.weather === "fog" ? 0.028 : 0.011);

    const camera = new THREE.PerspectiveCamera(65, w / h, 0.1, 180);
    const renderer = new THREE.WebGLRenderer({ antialias: graphicsQuality !== "low" });
    renderer.setSize(w, h);
    renderer.setPixelRatio(graphicsQuality === "low" ? 1 : 1.5);
    renderer.shadowMap.enabled = graphicsQuality !== "low";
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, event.weather === "night" ? 0.45 : 0.8));
    const sun = new THREE.DirectionalLight(0xfef08a, 1.3);
    sun.position.set(10, 18, 10);
    sun.castShadow = graphicsQuality !== "low";
    scene.add(sun);

    // 3-lane highway
    const roadTex = getAsphaltTexture(3, 18);
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(13.5, 260),
      new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.75 })
    );
    road.rotation.x = -Math.PI / 2;
    road.position.z = -100;
    road.receiveShadow = true;
    scene.add(road);

    const groundTex = getGrassTexture(12);
    const groundColor =
      event.environment === "Desert Highway"
        ? 0x92400e
        : event.environment === "Snow Pass"
        ? 0xcbd5e1
        : 0x14532d;
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(140, 260),
      new THREE.MeshStandardMaterial({
        map: event.environment === "Coastal Highway" || event.environment === "Mountain Roads" ? groundTex : null,
        color: groundColor,
        roughness: 0.95,
      })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, -0.04, -100);
    scene.add(ground);

    // Roadside trees/pillars
    const props: THREE.Object3D[] = [];
    for (let z = -10; z > -140; z -= 14) {
      for (const side of [-1, 1]) {
        const tree = buildJungleTree(1.1);
        tree.position.set(side * (9.5 + Math.random() * 4), 0, z);
        scene.add(tree);
        props.push(tree);
      }
    }

    // Player sculpted vehicle
    const { group: playerCar, wheels } = buildRealisticVehicle({
      spec,
      paintColor: garage.paintColor,
      spoilerStyle: garage.spoilerStyle,
      wheelStyle: garage.wheelStyle,
    });
    scene.add(playerCar);

    // AI Racers
    const aiRacers: { group: THREE.Group; speed: number; laneX: number }[] = [];
    for (let i = 0; i < event.aiCount; i++) {
      const aiSpec = VEHICLE_CATALOG[(i + 1) % VEHICLE_CATALOG.length];
      const { group } = buildRealisticVehicle({ spec: aiSpec });
      const laneX = (i - 1) * 3.6;
      group.position.set(laneX, 0, -18 - i * 12);
      scene.add(group);
      aiRacers.push({ group, speed: 0.45 + i * 0.05, laneX });
    }

    // Traffic
    const traffic: { group: THREE.Group; speed: number }[] = [];

    let vel = 0;
    let dist = 0;
    let frame = 0;
    let done = false;
    let raf = 0;

    const maxVel = (spec.topSpeedKmh / 250) * 0.85;
    const accelRate = (spec.acceleration / 100) * 0.018;
    const steerRate = (spec.handling / 100) * 0.14 * (event.weather === "rain" ? 0.82 : 1);
    const brakeRate = (spec.braking / 100) * 0.032;

    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (pausedRef.current || done) {
        renderer.render(scene, camera);
        return;
      }

      frame++;
      const k = keysRef.current;
      if (k["w"] || k["arrowup"]) vel = Math.min(maxVel, vel + accelRate);
      else if (k["s"] || k["arrowdown"]) vel = Math.max(-0.22, vel - brakeRate);
      else vel *= 0.985;

      // Handbrake drift
      if (k[" "]) vel *= 0.94;

      if (k["a"] || k["arrowleft"]) {
        playerCar.position.x = Math.max(-5.2, playerCar.position.x - steerRate);
        playerCar.rotation.y = 0.08;
      } else if (k["d"] || k["arrowright"]) {
        playerCar.position.x = Math.min(5.2, playerCar.position.x + steerRate);
        playerCar.rotation.y = -0.08;
      } else {
        playerCar.rotation.y *= 0.82;
      }

      wheels.forEach((wh) => (wh.rotation.x -= vel * 0.55));
      roadTex.offset.y -= vel * 0.08;
      dist += Math.max(0, vel * 3.2);

      for (const p of props) {
        p.position.z += vel * 1.4;
        if (p.position.z > 12) p.position.z = -135;
      }

      // AI Racers
      for (const ai of aiRacers) {
        ai.group.position.z += vel - ai.speed;
        if (ai.group.position.z > 18) ai.group.position.z = -110;
      }

      // Spawn Traffic
      if (frame % Math.max(30, Math.round(70 / event.trafficDensity)) === 0 && vel > 0.1) {
        const tSpec = VEHICLE_CATALOG[Math.floor(Math.random() * VEHICLE_CATALOG.length)];
        const { group } = buildRealisticVehicle({ spec: tSpec, spoilerStyle: "none" });
        const laneX = [-3.8, 0, 3.8][Math.floor(Math.random() * 3)];
        group.position.set(laneX, 0, -130);
        scene.add(group);
        traffic.push({ group, speed: 0.22 + Math.random() * 0.12 });
      }

      for (let i = traffic.length - 1; i >= 0; i--) {
        const t = traffic[i];
        t.group.position.z += vel + t.speed;

        if (
          Math.abs(t.group.position.z - playerCar.position.z) < 3.4 &&
          Math.abs(t.group.position.x - playerCar.position.x) < 1.65
        ) {
          done = true;
          sfx.hit(soundVol);
          reportGameOver({
            score: Math.round(dist),
            won: false,
            summary: `Crashed after ${Math.round(dist)}m in ${event.environment}!`,
          });
        }

        if (t.group.position.z > 14) {
          scene.remove(t.group);
          traffic.splice(i, 1);
        }
      }

      if (dist >= event.targetDistance && !done) {
        done = true;
        completeLevel("horizon-drive", event.level, 3);
        reportGameOver({
          score: Math.round(dist) + 300,
          won: true,
          summary: `Finished ${event.name}! 3★`,
        });
      }

      if (frame % 6 === 0) {
        const speedKmh = Math.round((vel / maxVel) * spec.topSpeedKmh);
        const gearNum = vel < 0 ? "R" : vel < 0.02 ? "N" : String(Math.min(6, 1 + Math.floor((speedKmh / spec.topSpeedKmh) * 6)));
        const rpm = vel < 0.02 ? 12 : Math.min(100, Math.round(((speedKmh % 55) / 55) * 80 + 20));
        setHud({ speedKmh: Math.abs(speedKmh), gear: gearNum, rpm, distance: Math.round(dist) });
      }

      if (cockpitRef.current) {
        camera.position.set(playerCar.position.x, 1.32, -0.35);
        camera.lookAt(playerCar.position.x, 1.15, -24);
      } else {
        camera.position.set(playerCar.position.x * 0.72, 3.2, 6.4);
        camera.lookAt(playerCar.position.x, 0.85, -10);
      }

      renderer.render(scene, camera);
    };
    loop();

    return () => {
      cancelAnimationFrame(raf);
      renderer.dispose();
    };
  }, [restartKey, event, spec, garage, graphicsQuality, soundVol, completeLevel, reportGameOver]);

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-2 w-full">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="primary">{event.name}</Badge>
          <Badge variant="secondary">{spec.name} • {event.weather}</Badge>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="warning" className="font-mono">{hud.speedKmh} km/h • G:{hud.gear}</Badge>
          <Badge variant="success" className="font-mono">{hud.distance} / {event.targetDistance}m</Badge>
          <Button size="sm" variant="secondary" onClick={() => setCockpitCam((v) => !v)}>
            <Camera className="h-3.5 w-3.5" />
            {cockpitCam ? "Cockpit" : "Chase"}
          </Button>
          <Button size="sm" variant="primary" onClick={() => setGarageOpen(true)}>
            <Wrench className="h-3.5 w-3.5" />
            3D Garage
          </Button>
        </div>
      </div>

      <div
        ref={mountRef}
        className="w-full h-[420px] rounded-2xl overflow-hidden border border-slate-800"
      />

      <LevelSelectMap
        gameId="horizon-drive"
        levels={HORIZON_EVENTS.map((e) => ({
          level: e.level,
          name: e.name,
          subtitle: `${e.targetDistance}m • ${e.weather}`,
        }))}
        selectedLevel={selectedLevel}
        onSelectLevel={setSelectedLevel}
      />

      <VehicleGarageModal open={garageOpen} onClose={() => setGarageOpen(false)} />
    </div>
  );
}
