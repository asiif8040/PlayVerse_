"use client";

import * as React from "react";
import * as THREE from "three";
import { Magnet, Zap, Trophy, RotateCcw, AlertTriangle, Play, Home } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  animateHumanRunner,
  animateJungleBeast,
  buildFallenTrunk,
  buildHumanRunnerRig,
  buildJungleBeastRig,
  buildMagnetPickup,
  buildRockWall,
  buildRotatingTrap,
  buildSpeedBoostPickup,
  buildStoneGate,
  buildWoodenBridgeGap,
  type BeastAnimState,
  type RunnerActionState,
} from "@/engine3d/models";
import {
  buildEnvironmentSegment,
  pickNextSegmentType,
  SEGMENT_LENGTH,
  type ActiveSegment,
} from "@/engine3d/jungleSegments";
import { useProgressionStore } from "@/stores/useProgressionStore";
import { sfx } from "@/lib/audio/sfx";

interface Props {
  paused: boolean;
  restartKey: number;
  soundVol: number;
  graphicsQuality: "low" | "medium" | "high" | "ultra";
  reportGameOver?: (res: { score: number; won: boolean; summary: string }) => void;
}

const LANES = [-2.3, 0, 2.3];
const FIXED_DT = 1 / 60;
const GRAVITY = -34;
const JUMP_VELOCITY = 13.4;
const INITIAL_SPEED = 11.5;
const MAX_SPEED = 26.5;
const MAGNET_DURATION = 9;
const BOOST_DURATION = 5;
const MAGNET_RANGE = 18;
const SEGMENT_COUNT = 8;

type RunState = "MENU" | "RUNNING" | "CAPTURE" | "GAME_OVER";

type ItemKind =
  | "trunk"
  | "gate"
  | "boulder"
  | "rock_wall"
  | "rotating_trap"
  | "bridge_gap"
  | "coin"
  | "magnet"
  | "boost";

export default function JungleEscapeGame({
  paused,
  restartKey,
  soundVol,
  graphicsQuality,
}: Props) {
  const { highScores, bestDistances, recordCompletion } = useProgressionStore();
  const [runState, setRunState] = React.useState<RunState>("MENU");
  const [runId, setRunId] = React.useState(0);
  const [gameOverStats, setGameOverStats] = React.useState<{
    score: number;
    distance: number;
    coins: number;
    isNewRecord: boolean;
    reason: string;
  } | null>(null);

  const [hud, setHud] = React.useState({
    score: 0,
    distance: 0,
    coins: 0,
    magnetSec: 0,
    boostSec: 0,
    beastDist: 10.5,
  });

  const mountRef = React.useRef<HTMLDivElement>(null);
  const runStateRef = React.useRef<RunState>(runState);
  runStateRef.current = runState;
  const pausedRef = React.useRef(paused);
  pausedRef.current = paused;

  const ctrlRef = React.useRef({
    lane: 1,
    x: 0,
    y: 0,
    vy: 0,
    grounded: true,
    slideTimer: 0,
    magnetTimer: 0,
    boostTimer: 0,
    landingDip: 0,
    simTime: 0,
    beastDist: 10.5,
    beastX: 0,
    beastRoarTimer: 0,
    captureTimer: 0,
    captureReason: "",
  });

  const touchStart = React.useRef<{ x: number; y: number } | null>(null);

  const startNewRun = React.useCallback(() => {
    setGameOverStats(null);
    setRunState("RUNNING");
    setRunId((id) => id + 1);
  }, []);

  // If SoloGameShell triggers Restart button, start a fresh run
  React.useEffect(() => {
    if (restartKey > 0) {
      startNewRun();
    }
  }, [restartKey, startNewRun]);

  const shiftLane = React.useCallback(
    (d: number) => {
      if (pausedRef.current || runStateRef.current !== "RUNNING") return;
      ctrlRef.current.lane = Math.max(0, Math.min(2, ctrlRef.current.lane + d));
      sfx.click(soundVol);
    },
    [soundVol]
  );

  const triggerJump = React.useCallback(() => {
    if (pausedRef.current || runStateRef.current !== "RUNNING") return;
    const c = ctrlRef.current;
    if (c.grounded) {
      c.vy = JUMP_VELOCITY;
      c.grounded = false;
      c.slideTimer = 0;
      sfx.jump(soundVol);
    }
  }, [soundVol]);

  const triggerSlide = React.useCallback(() => {
    if (pausedRef.current || runStateRef.current !== "RUNNING") return;
    const c = ctrlRef.current;
    if (c.grounded) {
      c.slideTimer = 0.62;
      sfx.move(soundVol);
    } else {
      c.vy = Math.min(c.vy, -16);
      c.slideTimer = 0.62;
    }
  }, [soundVol]);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === "a" || k === "arrowleft") shiftLane(-1);
      if (k === "d" || k === "arrowright") shiftLane(1);
      if (k === "w" || k === "arrowup" || k === " ") {
        e.preventDefault();
        triggerJump();
      }
      if (k === "s" || k === "arrowdown") {
        e.preventDefault();
        triggerSlide();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [shiftLane, triggerJump, triggerSlide]);

  React.useEffect(() => {
    if (runState === "MENU") return;
    const container = mountRef.current;
    if (!container) return;

    ctrlRef.current = {
      lane: 1,
      x: 0,
      y: 0,
      vy: 0,
      grounded: true,
      slideTimer: 0,
      magnetTimer: 0,
      boostTimer: 0,
      landingDip: 0,
      simTime: 0,
      beastDist: 10.5,
      beastX: 0,
      beastRoarTimer: 0.9,
      captureTimer: 0,
      captureReason: "",
    };
    setHud({
      score: 0,
      distance: 0,
      coins: 0,
      magnetSec: 0,
      boostSec: 0,
      beastDist: 10.5,
    });

    const w = container.clientWidth || 860;
    const h = 500;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87ceeb);
    scene.fog = new THREE.FogExp2(0x87ceeb, 0.0075);

    const camera = new THREE.PerspectiveCamera(58, w / h, 0.1, 170);
    camera.position.set(0, 3.9, 6.8);
    camera.lookAt(0, 1.3, -8);

    const renderer = new THREE.WebGLRenderer({ antialias: graphicsQuality !== "low" });
    renderer.setSize(w, h);
    renderer.setPixelRatio(
      graphicsQuality === "low" ? 1 : graphicsQuality === "ultra" ? 2 : 1.5
    );
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.shadowMap.enabled = graphicsQuality !== "low";
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x3f6212, 1.05);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfffbeb, 1.75);
    sun.position.set(14, 24, 12);
    sun.castShadow = graphicsQuality !== "low";
    scene.add(sun);

    // Procedural Segment Pool (8 active segments = 192m)
    let segmentIndex = 0;
    const segments: ActiveSegment[] = [];
    for (let i = 0; i < SEGMENT_COUNT; i++) {
      const seg = buildEnvironmentSegment(pickNextSegmentType(segmentIndex++));
      seg.group.position.z = -i * SEGMENT_LENGTH;
      scene.add(seg.group);
      segments.push(seg);
    }

    // Player & Predator Beast
    const rig = buildHumanRunnerRig("#2563EB");
    scene.add(rig.root);

    const beast = buildJungleBeastRig();
    beast.root.position.set(0, 0, 3.4);
    scene.add(beast.root);

    // Water splash particles (visible on WATER_CROSSING segments)
    const splashGeo = new THREE.BufferGeometry();
    const splashPos = new Float32Array(30 * 3);
    splashGeo.setAttribute("position", new THREE.BufferAttribute(splashPos, 3));
    const splashPts = new THREE.Points(
      splashGeo,
      new THREE.PointsMaterial({ color: 0xe0f2fe, size: 0.16, transparent: true, opacity: 0.85 })
    );
    splashPts.visible = false;
    scene.add(splashPts);

    interface ActiveItem {
      mesh: THREE.Object3D;
      kind: ItemKind;
      blade?: THREE.Object3D;
      collected?: boolean;
      prevZ: number;
    }
    const items: ActiveItem[] = [];

    const spawnItem = (laneIdx: number, kind: ItemKind, zPos: number) => {
      const laneX = LANES[laneIdx];
      let mesh: THREE.Object3D;
      let blade: THREE.Object3D | undefined;

      if (kind === "coin") {
        mesh = new THREE.Mesh(
          new THREE.CylinderGeometry(0.34, 0.34, 0.1, 16),
          new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, metalness: 0.75 })
        );
        mesh.rotation.x = Math.PI / 2;
        mesh.position.set(laneX, 0.95, zPos);
      } else if (kind === "magnet") {
        mesh = buildMagnetPickup();
        mesh.position.set(laneX, 1.05, zPos);
      } else if (kind === "boost") {
        mesh = buildSpeedBoostPickup();
        mesh.position.set(laneX, 1.05, zPos);
      } else if (kind === "trunk") {
        mesh = buildFallenTrunk();
        mesh.position.set(laneX, 0, zPos);
      } else if (kind === "gate") {
        mesh = buildStoneGate();
        mesh.position.set(laneX, 0, zPos);
      } else if (kind === "rock_wall") {
        mesh = buildRockWall();
        mesh.position.set(laneX, 0, zPos);
      } else if (kind === "bridge_gap") {
        mesh = buildWoodenBridgeGap();
        mesh.position.set(laneX, 0, zPos);
      } else if (kind === "rotating_trap") {
        const built = buildRotatingTrap();
        mesh = built.group;
        blade = built.blade;
        mesh.position.set(laneX, 0, zPos);
      } else {
        mesh = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.7, 1),
          new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 })
        );
        mesh.position.set(laneX, 0.7, zPos);
      }

      scene.add(mesh);
      items.push({ mesh, kind, blade, prevZ: zPos });
    };

    const spawnPattern = (distanceM: number) => {
      const lanes = [0, 1, 2].sort(() => Math.random() - 0.5);
      const safeLane = lanes[0];
      const obsLane1 = lanes[1];
      const obsLane2 = lanes[2];

      const pool: ItemKind[] = ["trunk", "gate", "boulder", "rock_wall"];
      if (distanceM > 150) pool.push("bridge_gap");
      if (distanceM > 300) pool.push("rotating_trap");
      const pickObs = () => pool[Math.floor(Math.random() * pool.length)];

      spawnItem(obsLane1, pickObs(), -115);
      if (distanceM > 220 && Math.random() < 0.55) {
        spawnItem(obsLane2, pickObs(), -115);
      }

      const r = Math.random();
      if (r < 0.08) {
        spawnItem(safeLane, "magnet", -111);
        spawnItem(safeLane, "coin", -115);
        spawnItem(safeLane, "coin", -118);
        spawnItem(safeLane, "coin", -121);
      } else if (r < 0.14) {
        spawnItem(safeLane, "boost", -113);
      } else {
        spawnItem(safeLane, "coin", -112);
        spawnItem(safeLane, "coin", -115);
      }
    };

    let dist = 0;
    let coins = 0;
    let spawnAccum = 0;
    let hudAccum = 0;
    let accumulator = 0;
    let lastTime = performance.now();
    let raf = 0;

    const triggerCapture = (reason: string) => {
      if (runStateRef.current !== "RUNNING") return;
      runStateRef.current = "CAPTURE";
      setRunState("CAPTURE");
      ctrlRef.current.captureTimer = 1.45;
      ctrlRef.current.captureReason = reason;
      ctrlRef.current.beastRoarTimer = 1.45;
      sfx.hit(soundVol);
    };

    const stepPhysics = (dt: number) => {
      const c = ctrlRef.current;
      c.simTime += dt;

      if (runStateRef.current === "CAPTURE") {
        // Player downed near obstacle; beast charges up to player and performs capture!
        animateHumanRunner(rig, "dead", c.simTime);
        beast.root.position.x += (c.x - beast.root.position.x) * Math.min(1, dt * 8);
        beast.root.position.z = Math.max(1.05, beast.root.position.z - 6.5 * dt);
        animateJungleBeast(beast, beast.root.position.z <= 1.2 ? "attack" : "fast_chase", c.simTime);

        // Smooth camera pan toward capture location
        camera.position.x += (c.x * 0.5 + 1.2 - camera.position.x) * Math.min(1, dt * 3);
        camera.position.z += (5.2 - camera.position.z) * Math.min(1, dt * 3);
        camera.lookAt(c.x, 0.7, 0.4);

        c.captureTimer -= dt;
        if (c.captureTimer <= 0) {
          runStateRef.current = "GAME_OVER";
          setRunState("GAME_OVER");
          const finalDist = Math.round(dist);
          const finalScore = finalDist + coins * 15;
          const prevBest = highScores["jungle-escape"] ?? 0;
          recordCompletion({
            gameId: "jungle-escape",
            score: finalScore,
            distance: finalDist,
            won: false,
          });
          setGameOverStats({
            score: finalScore,
            distance: finalDist,
            coins,
            isNewRecord: finalScore > prevBest,
            reason: c.captureReason,
          });
        }
        return;
      }

      if (runStateRef.current !== "RUNNING") return;

      spawnAccum += dt;
      hudAccum += dt;

      if (c.magnetTimer > 0) c.magnetTimer = Math.max(0, c.magnetTimer - dt);
      if (c.boostTimer > 0) c.boostTimer = Math.max(0, c.boostTimer - dt);
      if (c.slideTimer > 0) c.slideTimer = Math.max(0, c.slideTimer - dt);
      if (c.beastRoarTimer > 0) c.beastRoarTimer = Math.max(0, c.beastRoarTimer - dt);
      if (c.landingDip > 0) c.landingDip = Math.max(0, c.landingDip - dt * 3);

      // Smooth distance-based speed scaling
      const baseSpeed = Math.min(MAX_SPEED, INITIAL_SPEED + dist * 0.0065);
      const speedMps = baseSpeed * (c.boostTimer > 0 ? 1.38 : 1);
      const dzStep = speedMps * dt;
      dist += dzStep;

      // Recover chase gap during clean running
      c.beastDist = Math.min(11.5, c.beastDist + (c.boostTimer > 0 ? 1.1 : 0.25) * dt);

      // Player X & Y physics
      const targetX = LANES[c.lane];
      const dxMove = targetX - c.x;
      c.x += dxMove * Math.min(1, dt * 15);
      rig.root.position.x = c.x;
      rig.root.rotation.z = -dxMove * 0.12;

      if (!c.grounded) {
        c.vy += GRAVITY * dt;
        c.y += c.vy * dt;
        if (c.y <= 0) {
          c.y = 0;
          c.vy = 0;
          c.grounded = true;
          c.landingDip = 0.24;
        }
      }
      rig.root.position.y = c.y;

      const action: RunnerActionState = !c.grounded
        ? c.vy > 0
          ? "jump"
          : "fall"
        : c.slideTimer > 0
        ? "slide"
        : "run";
      animateHumanRunner(rig, action, c.simTime);

      // Beast chase behind player
      c.beastX += (c.x - c.beastX) * Math.min(1, dt * 6);
      beast.root.position.x = c.beastX;
      beast.root.position.z = Math.min(4.6, 1.0 + c.beastDist * 0.32);
      const beastState: BeastAnimState =
        c.beastRoarTimer > 0 ? "roar" : c.beastDist < 5.0 ? "fast_chase" : "chase";
      animateJungleBeast(beast, beastState, c.simTime);

      // Scroll & Recycle Procedural Segments
      let inWater = false;
      for (const seg of segments) {
        seg.group.position.z += dzStep;
        if (seg.waterMesh) {
          seg.waterMesh.position.y =
            (seg.type === "FOREST_BRIDGE" ? -1.6 : 0.02) + Math.sin(c.simTime * 5) * 0.025;
        }
        if (
          seg.type === "WATER_CROSSING" &&
          Math.abs(seg.group.position.z) < SEGMENT_LENGTH / 2
        ) {
          inWater = true;
        }
      }

      // Recycle passed segments to the far front
      for (const seg of segments) {
        if (seg.group.position.z > SEGMENT_LENGTH + 6) {
          const minZ = Math.min(...segments.map((s) => s.group.position.z));
          const nextType = pickNextSegmentType(segmentIndex++);
          scene.remove(seg.group);
          const rebuilt = buildEnvironmentSegment(nextType);
          rebuilt.group.position.z = minZ - SEGMENT_LENGTH;
          scene.add(rebuilt.group);
          seg.type = rebuilt.type;
          seg.group = rebuilt.group;
          seg.waterMesh = rebuilt.waterMesh;
        }
      }

      // Water splash particles when running in shallow river
      splashPts.visible = inWater && c.grounded;
      if (splashPts.visible) {
        const arr = splashGeo.attributes.position.array as Float32Array;
        for (let p = 0; p < 30; p++) {
          arr[p * 3] = c.x + (Math.random() - 0.5) * 0.8;
          arr[p * 3 + 1] = Math.random() * 0.65;
          arr[p * 3 + 2] = (Math.random() - 0.3) * 0.9;
        }
        splashGeo.attributes.position.needsUpdate = true;
      }

      // Spawn obstacle patterns based on current speed
      const intervalSec = Math.max(0.75, 1.65 - dist * 0.00045);
      if (spawnAccum >= intervalSec) {
        spawnAccum = 0;
        spawnPattern(dist);
      }

      const playerH = c.slideTimer > 0 ? 0.85 : 1.75;

      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        it.prevZ = it.mesh.position.z;
        it.mesh.position.z += dzStep;

        if (it.kind === "boulder") it.mesh.rotation.x += 5 * dt;
        if (it.kind === "coin" || it.kind === "magnet" || it.kind === "boost") {
          it.mesh.rotation.y += 3.2 * dt;
        }
        if (it.kind === "rotating_trap" && it.blade) {
          it.blade.rotation.y += 3.5 * dt;
        }

        if (
          it.kind === "coin" &&
          c.magnetTimer > 0 &&
          it.mesh.position.z > -MAGNET_RANGE &&
          it.mesh.position.z < 1.5
        ) {
          it.mesh.position.x += (c.x - it.mesh.position.x) * Math.min(1, dt * 11);
          it.mesh.position.y += (c.y + 0.9 - it.mesh.position.y) * Math.min(1, dt * 9);
          it.mesh.position.z += (0 - it.mesh.position.z) * Math.min(1, dt * 7);
        }

        const currZ = it.mesh.position.z;
        const zThresh = it.kind === "bridge_gap" ? 1.15 : 0.78;
        const sweptHit =
          (it.prevZ <= zThresh && currZ >= -zThresh) || Math.abs(currZ) < zThresh;
        const dx = Math.abs(it.mesh.position.x - c.x);

        if (!it.collected && sweptHit && dx < 0.78) {
          if (it.kind === "coin") {
            it.collected = true;
            coins += 1;
            sfx.coin(soundVol);
            scene.remove(it.mesh);
            items.splice(i, 1);
            continue;
          } else if (it.kind === "magnet") {
            it.collected = true;
            c.magnetTimer = MAGNET_DURATION;
            sfx.win(soundVol);
            scene.remove(it.mesh);
            items.splice(i, 1);
            continue;
          } else if (it.kind === "boost") {
            it.collected = true;
            c.boostTimer = BOOST_DURATION;
            sfx.win(soundVol);
            scene.remove(it.mesh);
            items.splice(i, 1);
            continue;
          } else {
            let collided = false;
            if (it.kind === "trunk") collided = c.y < 0.65;
            else if (it.kind === "gate") collided = c.y + playerH > 1.3;
            else if (it.kind === "bridge_gap") collided = c.y < 0.25;
            else collided = c.y < 1.35;

            if (collided) {
              // DO NOT remove the obstacle! Leave it intact in the world and trigger capture!
              triggerCapture(
                it.kind === "bridge_gap"
                  ? "Fell through a broken bridge!"
                  : "Collided with an obstacle — the predator caught up!"
              );
              return;
            }
          }
        }

        if (currZ > 12) {
          scene.remove(it.mesh);
          items.splice(i, 1);
        }
      }

      // Smooth 3rd-person follow camera
      const targetFov = c.boostTimer > 0 ? 64 : 58;
      if (Math.abs(camera.fov - targetFov) > 0.1) {
        camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 6);
        camera.updateProjectionMatrix();
      }
      camera.position.x += (c.x * 0.65 - camera.position.x) * Math.min(1, dt * 8);
      camera.position.y = 3.9 + c.y * 0.35 - c.landingDip * 0.45;
      camera.lookAt(c.x * 0.4, 1.3 + c.y * 0.2, -9);

      if (hudAccum >= 0.08) {
        hudAccum = 0;
        const dRound = Math.round(dist);
        setHud({
          score: dRound + coins * 15,
          distance: dRound,
          coins,
          magnetSec: Math.ceil(c.magnetTimer),
          boostSec: Math.ceil(c.boostTimer),
          beastDist: Number(c.beastDist.toFixed(1)),
        });
      }
    };

    const animate = (now: number) => {
      raf = requestAnimationFrame(animate);
      const frameDt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (!pausedRef.current) {
        accumulator += frameDt;
        while (accumulator >= FIXED_DT) {
          stepPhysics(FIXED_DT);
          accumulator -= FIXED_DT;
          if (runStateRef.current === "GAME_OVER") break;
        }
      }

      renderer.render(scene, camera);
    };

    raf = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(raf);
      renderer.dispose();
    };
  }, [runId, graphicsQuality, soundVol, highScores, recordCompletion]);

  const bestScore = highScores["jungle-escape"] ?? 0;
  const bestDistance = bestDistances["jungle-escape"] ?? 0;

  return (
    <div className="relative w-full max-w-5xl space-y-3">
      <div className="relative overflow-hidden rounded-2xl border border-[#E7EAE6] bg-[#14251C] min-h-[500px]">
        {/* START SCREEN (MENU) */}
        {runState === "MENU" && (
          <div className="relative h-[500px] w-full">
            <img
              src="/images/games/jungle/hero.svg"
              alt="Jungle Escape"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#14251C]/95 via-[#14251C]/75 to-transparent flex items-center p-6 sm:p-12">
              <div className="max-w-md space-y-5 text-white">
                <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#A7F3D0]">
                  ENDLESS SURVIVAL RUNNER
                </span>
                <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight">
                  Jungle Escape
                </h2>
                <p className="text-sm text-slate-200 leading-relaxed">
                  Outrun the jungle predator across infinite trails, ancient temples, river crossings, and suspended bridges.
                </p>

                <div className="flex gap-4 text-xs">
                  <div className="rounded-xl bg-black/40 border border-white/15 px-3.5 py-2">
                    <p className="text-slate-300">Best Distance</p>
                    <p className="text-base font-semibold">{bestDistance}m</p>
                  </div>
                  <div className="rounded-xl bg-black/40 border border-white/15 px-3.5 py-2">
                    <p className="text-slate-300">Best Score</p>
                    <p className="text-base font-semibold">{bestScore}</p>
                  </div>
                </div>

                <Button
                  size="lg"
                  variant="primary"
                  className="bg-[#2E6F40] hover:bg-[#255C34] border-[#2E6F40] px-7"
                  onClick={startNewRun}
                >
                  <Play className="h-4 w-4 fill-current" />
                  Play Now
                </Button>

                <p className="text-xs text-slate-300">
                  A/D or ←/→ Move · W/Space/↑ Jump · S/↓ Slide · Swipe on mobile
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ACTIVE ENDLESS GAMEPLAY HUD */}
        {runState !== "MENU" && (
          <>
            <div className="pointer-events-none absolute top-3 left-3 z-10 space-y-1.5">
              <div className="rounded-xl bg-black/55 px-3.5 py-2 text-white backdrop-blur-sm">
                <p className="text-sm font-mono font-semibold">{hud.score} pts</p>
                <p className="text-[11px] text-slate-300 font-mono">{hud.distance}m</p>
              </div>
              <div className="flex items-center gap-1.5 rounded-xl bg-black/55 px-3 py-1.5 text-white backdrop-blur-sm">
                <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
                <span className="text-[11px] font-medium">
                  Predator: {hud.beastDist}m behind
                </span>
              </div>
            </div>

            <div className="pointer-events-none absolute top-3 right-3 z-10 flex items-center gap-2">
              <div
                className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-mono ${
                  hud.magnetSec > 0
                    ? "bg-blue-600/90 text-white"
                    : "bg-black/45 text-slate-400"
                }`}
              >
                <Magnet className="h-3.5 w-3.5" />
                <span>{hud.magnetSec > 0 ? `${hud.magnetSec}s` : "—"}</span>
              </div>

              <div
                className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-mono ${
                  hud.boostSec > 0
                    ? "bg-amber-500/95 text-slate-950 font-semibold"
                    : "bg-black/45 text-slate-400"
                }`}
              >
                <Zap className="h-3.5 w-3.5" />
                <span>{hud.boostSec > 0 ? `${hud.boostSec}s` : "—"}</span>
              </div>

              <div className="rounded-xl bg-black/55 px-3 py-1.5 text-xs font-mono font-semibold text-amber-300 backdrop-blur-sm">
                {hud.coins} Coins
              </div>
            </div>

            <div
              ref={mountRef}
              onTouchStart={(e) => {
                const t = e.touches[0];
                touchStart.current = { x: t.clientX, y: t.clientY };
              }}
              onTouchEnd={(e) => {
                if (!touchStart.current) return;
                const t = e.changedTouches[0];
                const dx = t.clientX - touchStart.current.x;
                const dy = t.clientY - touchStart.current.y;
                if (Math.abs(dx) > Math.abs(dy)) {
                  if (dx > 24) shiftLane(1);
                  else if (dx < -24) shiftLane(-1);
                } else {
                  if (dy < -24) triggerJump();
                  else if (dy > 24) triggerSlide();
                }
                touchStart.current = null;
              }}
              className="w-full h-[500px] touch-none"
            />
          </>
        )}

        {/* GAME OVER OVERLAY */}
        {runState === "GAME_OVER" && gameOverStats && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
            <div className="w-full max-w-md rounded-2xl border border-[#EAEAEA] bg-white p-6 text-center space-y-4 shadow-xl">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[#F6F7F5] border border-[#E7EAE6] text-[#2E6F40]">
                <Trophy className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-[#171717]">
                  {gameOverStats.isNewRecord ? "New Personal Record!" : "Caught by the Predator"}
                </h2>
                <p className="text-xs text-[#737373] mt-1">{gameOverStats.reason}</p>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-[#F6F7F5] p-2.5">
                  <p className="text-sm font-semibold text-[#171717]">{gameOverStats.score}</p>
                  <p className="text-[11px] text-[#737373]">Score</p>
                </div>
                <div className="rounded-xl bg-[#F6F7F5] p-2.5">
                  <p className="text-sm font-semibold text-[#171717]">{gameOverStats.distance}m</p>
                  <p className="text-[11px] text-[#737373]">Distance</p>
                </div>
                <div className="rounded-xl bg-[#F6F7F5] p-2.5">
                  <p className="text-sm font-semibold text-[#171717]">{gameOverStats.coins}</p>
                  <p className="text-[11px] text-[#737373]">Coins</p>
                </div>
              </div>

              <p className="text-xs text-[#737373]">
                Best Score: {Math.max(bestScore, gameOverStats.score)} · Best Distance:{" "}
                {Math.max(bestDistance, gameOverStats.distance)}m
              </p>

              <div className="flex gap-2.5 pt-1">
                <Button variant="primary" className="flex-1" onClick={startNewRun}>
                  <RotateCcw className="h-4 w-4" />
                  Run Again
                </Button>
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => setRunState("MENU")}
                >
                  <Home className="h-4 w-4" />
                  Main Menu
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
