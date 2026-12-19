"use client";

import * as THREE from "three";
import type { VehicleSpec } from "./vehicles";

// ============================================================================
// 1. ARTICULATED HUMAN ADVENTURER RIG (for Jungle Escape)
// ============================================================================
export interface HumanRunnerRig {
  root: THREE.Group;
  hips: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
}

export function buildHumanRunnerRig(outfitColor = "#2563EB"): HumanRunnerRig {
  const root = new THREE.Group();
  const hips = new THREE.Group();
  hips.position.y = 0.95;
  root.add(hips);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe2a882, roughness: 0.65 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: outfitColor, roughness: 0.55 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 });
  const packMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });

  // Torso
  const torso = new THREE.Group();
  hips.add(torso);
  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.62, 0.28), shirtMat);
  chest.position.y = 0.34;
  chest.castShadow = true;
  torso.add(chest);

  // Explorer backpack
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.44, 0.18), packMat);
  pack.position.set(0, 0.35, 0.2);
  pack.castShadow = true;
  torso.add(pack);

  // Head + explorer cap
  const head = new THREE.Group();
  head.position.y = 0.72;
  torso.add(head);
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 14), skinMat);
  cranium.position.y = 0.16;
  cranium.castShadow = true;
  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.23, 0.12, 14),
    new THREE.MeshStandardMaterial({ color: 0x92400e })
  );
  cap.position.y = 0.28;
  const brim = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.04, 0.18),
    new THREE.MeshStandardMaterial({ color: 0x92400e })
  );
  brim.position.set(0, 0.25, -0.18);
  head.add(cranium, cap, brim);

  // Arms
  const makeArm = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.35, 0.58, 0);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.34, 10), shirtMat);
    upper.position.y = -0.16;
    const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.3, 10), skinMat);
    fore.position.y = -0.44;
    pivot.add(upper, fore);
    torso.add(pivot);
    return pivot;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // Legs
  const makeLeg = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.14, 0, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.08, 0.44, 10), pantsMat);
    thigh.position.y = -0.22;
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.42, 10), pantsMat);
    shin.position.y = -0.62;
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.28), shoeMat);
    shoe.position.set(0, -0.86, -0.05);
    pivot.add(thigh, shin, shoe);
    hips.add(pivot);
    return pivot;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  return { root, hips, torso, head, leftArm, rightArm, leftLeg, rightLeg };
}

export type RunnerActionState = "run" | "jump" | "fall" | "slide" | "dead";

export function animateHumanRunner(
  rig: HumanRunnerRig,
  action: RunnerActionState,
  simTime: number
) {
  if (action === "dead") {
    rig.hips.rotation.x = 1.45;
    rig.hips.position.y = 0.28;
    rig.leftArm.rotation.x = -0.8;
    rig.rightArm.rotation.x = -0.6;
    return;
  }

  if (action === "slide") {
    // Low baseball-style feet-forward slide
    rig.hips.position.y = 0.38;
    rig.hips.rotation.x = -1.05;
    rig.leftLeg.rotation.x = 1.15;
    rig.rightLeg.rotation.x = 0.85;
    rig.leftArm.rotation.x = -0.5;
    rig.rightArm.rotation.x = -0.5;
    return;
  }

  if (action === "jump") {
    rig.hips.position.y = 0.95;
    rig.hips.rotation.x = 0.14;
    rig.leftLeg.rotation.x = -0.7;
    rig.rightLeg.rotation.x = 0.5;
    rig.leftArm.rotation.x = -1.15;
    rig.rightArm.rotation.x = -0.75;
    return;
  }

  if (action === "fall") {
    rig.hips.position.y = 0.92;
    rig.hips.rotation.x = 0.08;
    rig.leftLeg.rotation.x = 0.25;
    rig.rightLeg.rotation.x = -0.25;
    rig.leftArm.rotation.x = -1.8;
    rig.rightArm.rotation.x = -1.8;
    return;
  }

  // Forward-leaning athletic sprint cycle (negative X rotation leans torso forward toward -Z)
  const swing = Math.sin(simTime * 15);
  rig.hips.rotation.x = -0.14;
  rig.hips.position.y = 0.92 + Math.abs(Math.cos(simTime * 15)) * 0.07;
  rig.leftLeg.rotation.x = swing * 0.9;
  rig.rightLeg.rotation.x = -swing * 0.9;
  rig.leftArm.rotation.x = -swing * 0.8;
  rig.rightArm.rotation.x = swing * 0.8;
}

// ============================================================================
// 2. SCULPTED MULTI-PART 3D VEHICLES (Horizon Drive, Parking Master, Garage)
// ============================================================================
export interface VehicleBuildOptions {
  spec: VehicleSpec;
  paintColor?: string;
  spoilerStyle?: "none" | "sport" | "gt";
  wheelStyle?: "alloy" | "carbon" | "gold";
}

export function buildRealisticVehicle({
  spec,
  paintColor,
  spoilerStyle = "sport",
  wheelStyle = "alloy",
}: VehicleBuildOptions): { group: THREE.Group; wheels: THREE.Object3D[] } {
  const group = new THREE.Group();
  const wheels: THREE.Object3D[] = [];

  const color = paintColor || spec.defaultColor;
  const bodyMat = new THREE.MeshStandardMaterial({
    color,
    metalness: 0.55,
    roughness: 0.28,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x0b1324,
    metalness: 0.85,
    roughness: 0.12,
    transparent: true,
    opacity: 0.88,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.7 });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfef08a,
    emissiveIntensity: 0.9,
  });
  const taillightMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.9,
  });

  const w = spec.width;
  const l = spec.length;
  const isSuv = spec.category === "SUV" || spec.category === "Off-Road";
  const chassisH = isSuv ? 0.62 : 0.46;
  const clearance = isSuv ? 0.38 : 0.24;

  // Lower chassis
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(w, chassisH, l), bodyMat);
  chassis.position.y = clearance + chassisH / 2;
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  group.add(chassis);

  // Front splitter / bumper
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(w * 0.98, 0.14, 0.22), trimMat);
  bumper.position.set(0, clearance + 0.08, -l / 2 - 0.04);
  group.add(bumper);

  // Sloped hood accent
  const hood = new THREE.Mesh(new THREE.BoxGeometry(w * 0.82, 0.08, l * 0.32), bodyMat);
  hood.position.set(0, clearance + chassisH + 0.02, -l * 0.26);
  hood.rotation.x = 0.06;
  group.add(hood);

  // Cabin (angled greenhouse)
  const cabinH = isSuv ? 0.56 : 0.44;
  const cabinL = isSuv ? l * 0.58 : l * 0.46;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(w * 0.82, cabinH, cabinL), glassMat);
  cabin.position.set(0, clearance + chassisH + cabinH / 2 - 0.03, l * 0.06);
  cabin.castShadow = true;
  group.add(cabin);

  // Roof cap
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.78, 0.06, cabinL * 0.82),
    bodyMat
  );
  roof.position.set(0, clearance + chassisH + cabinH - 0.02, l * 0.07);
  group.add(roof);

  // Side mirrors
  for (const side of [-1, 1]) {
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.12), bodyMat);
    mirror.position.set(side * (w / 2 + 0.06), clearance + chassisH + 0.08, -l * 0.12);
    group.add(mirror);
  }

  // Headlights & Taillights
  for (const side of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.08), headlightMat);
    hl.position.set(side * (w * 0.33), clearance + chassisH * 0.55, -l / 2 - 0.01);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.12, 0.08), taillightMat);
    tl.position.set(side * (w * 0.32), clearance + chassisH * 0.6, l / 2 + 0.01);
    group.add(hl, tl);
  }

  // Spoiler
  if (spoilerStyle !== "none" && !isSuv) {
    const wingW = spoilerStyle === "gt" ? w * 1.02 : w * 0.86;
    const wingH = spoilerStyle === "gt" ? 0.24 : 0.14;
    const wing = new THREE.Mesh(new THREE.BoxGeometry(wingW, 0.06, 0.26), trimMat);
    wing.position.set(0, clearance + chassisH + wingH, l / 2 - 0.16);
    group.add(wing);
    for (const side of [-1, 1]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.06, wingH, 0.12), trimMat);
      strut.position.set(side * (w * 0.28), clearance + chassisH + wingH / 2, l / 2 - 0.16);
      group.add(strut);
    }
  }

  // 4 Rotating Wheels with Rims
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 });
  const rimColor =
    wheelStyle === "gold" ? 0xfacc15 : wheelStyle === "carbon" ? 0x1e293b : 0xcbd5e1;
  const rimMat = new THREE.MeshStandardMaterial({
    color: rimColor,
    metalness: 0.85,
    roughness: 0.2,
  });

  const wheelRadius = isSuv ? 0.38 : 0.33;
  const wheelCoords: [number, number][] = [
    [-w / 2 + 0.04, -l * 0.31],
    [w / 2 - 0.04, -l * 0.31],
    [-w / 2 + 0.04, l * 0.31],
    [w / 2 - 0.04, l * 0.31],
  ];

  for (const [wx, wz] of wheelCoords) {
    const wheelGroup = new THREE.Group();
    wheelGroup.position.set(wx, wheelRadius, wz);
    const tire = new THREE.Mesh(
      new THREE.CylinderGeometry(wheelRadius, wheelRadius, 0.24, 18),
      tireMat
    );
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(wheelRadius * 0.58, wheelRadius * 0.58, 0.26, 12),
      rimMat
    );
    rim.rotation.z = Math.PI / 2;
    wheelGroup.add(tire, rim);
    group.add(wheelGroup);
    wheels.push(wheelGroup);
  }

  return { group, wheels };
}

// ============================================================================
// 3. DETAILED ENVIRONMENT PROPS (Trees, Traffic Cones, Pillars, Streetlights)
// ============================================================================
export function buildJungleTree(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18 * scale, 0.34 * scale, 3.6 * scale, 10),
    new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.9 })
  );
  trunk.position.y = 1.8 * scale;
  trunk.castShadow = true;
  g.add(trunk);

  const leafColors = [0x15803d, 0x16a34a, 0x22c55e];
  const clusters: [number, number, number, number][] = [
    [0, 3.9, 0, 1.45],
    [-0.75, 3.3, 0.4, 1.05],
    [0.75, 3.4, -0.35, 1.1],
    [0.2, 4.5, 0.3, 0.95],
  ];
  clusters.forEach(([x, y, z, r], idx) => {
    const canopy = new THREE.Mesh(
      new THREE.IcosahedronGeometry(r * scale, 1),
      new THREE.MeshStandardMaterial({
        color: leafColors[idx % leafColors.length],
        roughness: 0.78,
      })
    );
    canopy.position.set(x * scale, y * scale, z * scale);
    canopy.castShadow = true;
    g.add(canopy);
  });

  // Base fern fronds
  const fernMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.85 });
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2;
    const fern = new THREE.Mesh(new THREE.BoxGeometry(0.9 * scale, 0.12 * scale, 0.25 * scale), fernMat);
    fern.position.set(Math.cos(angle) * 0.45 * scale, 0.22 * scale, Math.sin(angle) * 0.45 * scale);
    fern.rotation.y = -angle;
    fern.rotation.z = 0.25;
    g.add(fern);
  }
  return g;
}

// ============================================================================
// 4. REAL 3D POWER-UPS (Horseshoe Magnet & Lightning Speed Boost)
// ============================================================================
export function buildMagnetPickup(): THREE.Group {
  const g = new THREE.Group();
  const redMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    metalness: 0.55,
    roughness: 0.25,
  });
  const blueMat = new THREE.MeshStandardMaterial({
    color: 0x2563eb,
    metalness: 0.55,
    roughness: 0.25,
  });
  const tipMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.85,
    roughness: 0.15,
  });

  // U-shaped horseshoe arc
  const arc = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.085, 12, 24, Math.PI), redMat);
  arc.position.y = 0.05;
  g.add(arc);

  // Left arm (red + steel tip)
  const leftArm = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.24, 12), redMat);
  leftArm.position.set(-0.28, -0.07, 0);
  const leftTip = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.1, 12), tipMat);
  leftTip.position.set(-0.28, -0.22, 0);

  // Right arm (blue + steel tip)
  const rightArm = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.24, 12), blueMat);
  rightArm.position.set(0.28, -0.07, 0);
  const rightTip = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.1, 12), tipMat);
  rightTip.position.set(0.28, -0.22, 0);

  g.add(leftArm, leftTip, rightArm, rightTip);
  g.scale.setScalar(1.25);
  return g;
}

export function buildSpeedBoostPickup(): THREE.Group {
  const g = new THREE.Group();
  const boltMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.45,
    metalness: 0.4,
    roughness: 0.25,
  });
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    metalness: 0.7,
    roughness: 0.2,
  });

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.055, 12, 28), ringMat);
  // Sculpted 3D lightning bolt inside ring
  const topBlade = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.36, 4), boltMat);
  topBlade.position.set(0.05, 0.12, 0);
  topBlade.rotation.z = -0.35;
  const botBlade = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.36, 4), boltMat);
  botBlade.position.set(-0.05, -0.12, 0);
  botBlade.rotation.z = Math.PI - 0.35;

  g.add(ring, topBlade, botBlade);
  g.scale.setScalar(1.15);
  return g;
}

// ============================================================================
// 5. ORIGINAL JUNGLE PREDATOR BEAST RIG
// ============================================================================
export interface JungleBeastRig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  jaw: THREE.Group;
  legs: THREE.Group[];
  tail: THREE.Group;
}

export type BeastAnimState = "chase" | "fast_chase" | "roar" | "attack";

export function buildJungleBeastRig(): JungleBeastRig {
  const root = new THREE.Group();
  const furMat = new THREE.MeshStandardMaterial({ color: 0x291c14, roughness: 0.85 });
  const maneMat = new THREE.MeshStandardMaterial({ color: 0x1c140f, roughness: 0.92 });
  const fangMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.9,
  });

  const body = new THREE.Group();
  body.position.y = 0.85;
  root.add(body);

  // Muscular torso & shoulders
  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.72, 1.35), furMat);
  chest.castShadow = true;
  const mane = new THREE.Mesh(new THREE.DodecahedronGeometry(0.58, 1), maneMat);
  mane.position.set(0, 0.14, -0.45);
  body.add(chest, mane);

  // Head & Snout (facing -Z toward the player)
  const head = new THREE.Group();
  head.position.set(0, 0.28, -0.82);
  body.add(head);
  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.52, 0.68), furMat);
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.45), furMat);
  snout.position.set(0, -0.04, -0.42);
  const earL = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.24, 5), maneMat);
  earL.position.set(-0.24, 0.32, 0.05);
  const earR = earL.clone();
  earR.position.x = 0.24;
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), eyeMat);
  eyeL.position.set(-0.18, 0.12, -0.34);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.18;
  head.add(skull, snout, earL, earR, eyeL, eyeR);

  // Articulated Jaw with Fangs
  const jaw = new THREE.Group();
  jaw.position.set(0, -0.18, -0.22);
  const lowerJaw = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.42), maneMat);
  lowerJaw.position.z = -0.18;
  const fangL = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.16, 6), fangMat);
  fangL.position.set(-0.12, 0.1, -0.34);
  const fangR = fangL.clone();
  fangR.position.x = 0.12;
  jaw.add(lowerJaw, fangL, fangR);
  head.add(jaw);

  // 4 Articulated Legs
  const legCoords: [number, number][] = [
    [-0.36, -0.45],
    [0.36, -0.45],
    [-0.36, 0.48],
    [0.36, 0.48],
  ];
  const legs = legCoords.map(([lx, lz]) => {
    const pivot = new THREE.Group();
    pivot.position.set(lx, -0.12, lz);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.55, 8), furMat);
    upper.position.y = -0.26;
    const paw = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.3), maneMat);
    paw.position.set(0, -0.62, -0.05);
    pivot.add(upper, paw);
    body.add(pivot);
    return pivot;
  });

  // Tail
  const tail = new THREE.Group();
  tail.position.set(0, 0.18, 0.68);
  const tailMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.9, 8), maneMat);
  tailMesh.rotation.x = 1.1;
  tailMesh.position.set(0, 0.15, 0.38);
  tail.add(tailMesh);
  body.add(tail);

  return { root, body, head, jaw, legs, tail };
}

export function animateJungleBeast(
  beast: JungleBeastRig,
  state: BeastAnimState,
  simTime: number
) {
  const speed = state === "fast_chase" ? 18 : 13;
  const stride = Math.sin(simTime * speed);

  if (state === "roar" || state === "attack") {
    beast.jaw.rotation.x = 0.55;
    beast.head.rotation.x = state === "roar" ? -0.25 : 0.15;
  } else {
    beast.jaw.rotation.x = 0.12 + Math.abs(Math.sin(simTime * 6)) * 0.1;
    beast.head.rotation.x = 0;
  }

  beast.body.position.y = 0.84 + Math.abs(Math.cos(simTime * speed)) * 0.12;
  // Front legs & back legs gallop in pairs
  beast.legs[0].rotation.x = stride * 0.85;
  beast.legs[1].rotation.x = stride * 0.75;
  beast.legs[2].rotation.x = -stride * 0.85;
  beast.legs[3].rotation.x = -stride * 0.75;
  beast.tail.rotation.y = Math.sin(simTime * 10) * 0.35;
}

export function buildTrafficCone(): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.06, 0.45),
    new THREE.MeshStandardMaterial({ color: 0xea580c })
  );
  base.position.y = 0.03;
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(0.16, 0.55, 12),
    new THREE.MeshStandardMaterial({ color: 0xf97316 })
  );
  cone.position.y = 0.3;
  const stripe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.12, 0.12, 12),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc })
  );
  stripe.position.y = 0.34;
  g.add(base, cone, stripe);
  return g;
}

export function buildTemplePillar(height = 4): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.85 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.4, 1.1), mat);
  base.position.y = 0.2;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, height - 0.8, 10), mat);
  shaft.position.y = height / 2;
  const cap = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.4, 1.15), mat);
  cap.position.y = height - 0.2;
  g.add(base, shaft, cap);
  return g;
}

export function buildFallenTrunk(): THREE.Group {
  const g = new THREE.Group();
  const barkMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.92 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.38, 2.0, 12), barkMat);
  trunk.rotation.z = Math.PI / 2;
  trunk.position.y = 0.38;
  trunk.castShadow = true;
  const branch = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.7, 7), leafMat);
  branch.position.set(0.75, 0.65, 0);
  branch.rotation.z = -0.5;
  g.add(trunk, branch);
  return g;
}

export function buildStoneGate(): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.88 });
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.85, 0.85), mat);
  lintel.position.y = 1.82;
  lintel.castShadow = true;
  const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.2, 0.75), mat);
  p1.position.set(-0.96, 1.1, 0);
  const p2 = p1.clone();
  p2.position.x = 0.96;
  const moss = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 0.16, 0.9),
    new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.9 })
  );
  moss.position.y = 2.28;
  g.add(lintel, p1, p2, moss);
  return g;
}

export function buildRotatingTrap(): { group: THREE.Group; blade: THREE.Object3D } {
  const group = new THREE.Group();
  const post = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.24, 1.4, 10),
    new THREE.MeshStandardMaterial({ color: 0x44403c, roughness: 0.8 })
  );
  post.position.y = 0.7;
  const blade = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.18, 0.22),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.5, roughness: 0.3 })
  );
  blade.position.y = 0.65;
  group.add(post, blade);
  return { group, blade };
}

export function buildRockWall(): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.92 });
  const main = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 1), mat);
  main.position.y = 1.05;
  main.scale.set(1.05, 1.35, 0.85);
  main.castShadow = true;
  g.add(main);
  return g;
}

export function buildWoodenBridgeGap(): THREE.Group {
  const g = new THREE.Group();
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    roughness: 0.2,
    metalness: 0.1,
    transparent: true,
    opacity: 0.85,
  });
  const pit = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 3.2), waterMat);
  pit.rotation.x = -Math.PI / 2;
  pit.position.y = 0.03;
  const plankMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
  const frontEdge = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.14, 0.3), plankMat);
  frontEdge.position.set(0, 0.07, 1.5);
  const backEdge = frontEdge.clone();
  backEdge.position.z = -1.5;
  g.add(pit, frontEdge, backEdge);
  return g;
}
