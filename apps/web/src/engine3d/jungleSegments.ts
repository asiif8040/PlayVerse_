"use client";

import * as THREE from "three";
import { buildJungleTree, buildRockWall, buildTemplePillar } from "./models";
import { getGrassTexture, getTempleStoneTexture, getWoodTexture } from "./textures";

export type SegmentType =
  | "JUNGLE_TRAIL"
  | "ANCIENT_TEMPLE"
  | "WATER_CROSSING"
  | "FOREST_BRIDGE"
  | "MOUNTAIN_JUNGLE"
  | "ANCIENT_RUINS";

export const SEGMENT_LENGTH = 24;

export interface ActiveSegment {
  type: SegmentType;
  group: THREE.Group;
  waterMesh?: THREE.Mesh;
}

const SEGMENT_SEQUENCE: SegmentType[] = [
  "JUNGLE_TRAIL",
  "JUNGLE_TRAIL",
  "ANCIENT_TEMPLE",
  "WATER_CROSSING",
  "FOREST_BRIDGE",
  "MOUNTAIN_JUNGLE",
  "ANCIENT_RUINS",
  "WATER_CROSSING",
];

export function pickNextSegmentType(index: number): SegmentType {
  if (index <= 1) return "JUNGLE_TRAIL";
  return SEGMENT_SEQUENCE[index % SEGMENT_SEQUENCE.length];
}

export function buildEnvironmentSegment(type: SegmentType): ActiveSegment {
  const group = new THREE.Group();
  let waterMesh: THREE.Mesh | undefined;

  const stoneTex = getTempleStoneTexture(3);
  const grassTex = getGrassTexture(3);
  const woodTex = getWoodTexture("#7c4a21");

  // Side terrain banks
  const bankColor =
    type === "MOUNTAIN_JUNGLE"
      ? 0x475569
      : type === "ANCIENT_TEMPLE" || type === "ANCIENT_RUINS"
      ? 0x2d4a36
      : 0x22543d;

  const bankMat = new THREE.MeshStandardMaterial({
    map: type === "JUNGLE_TRAIL" ? grassTex : null,
    color: bankColor,
    roughness: 0.92,
  });

  if (type === "WATER_CROSSING") {
    // Traversable shallow water river + wet stepping stone center path
    const riverBed = new THREE.Mesh(
      new THREE.PlaneGeometry(60, SEGMENT_LENGTH),
      new THREE.MeshStandardMaterial({ color: 0x1e3a2f, roughness: 0.95 })
    );
    riverBed.rotation.x = -Math.PI / 2;
    riverBed.position.y = -0.18;
    group.add(riverBed);

    waterMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(58, SEGMENT_LENGTH),
      new THREE.MeshStandardMaterial({
        color: 0x0ea5e9,
        roughness: 0.15,
        metalness: 0.25,
        transparent: true,
        opacity: 0.72,
      })
    );
    waterMesh.rotation.x = -Math.PI / 2;
    waterMesh.position.y = 0.02;
    group.add(waterMesh);

    // Wet stone causeway (slightly submerged so player splashes through!)
    const wetStone = new THREE.Mesh(
      new THREE.BoxGeometry(7.6, 0.14, SEGMENT_LENGTH),
      new THREE.MeshStandardMaterial({
        map: stoneTex,
        color: 0x94a3b8,
        roughness: 0.25,
        metalness: 0.15,
      })
    );
    wetStone.position.y = -0.06;
    wetStone.receiveShadow = true;
    group.add(wetStone);
  } else if (type === "FOREST_BRIDGE") {
    // Water gorge underneath bridge
    waterMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(60, SEGMENT_LENGTH),
      new THREE.MeshStandardMaterial({
        color: 0x0284c7,
        roughness: 0.2,
        transparent: true,
        opacity: 0.8,
      })
    );
    waterMesh.rotation.x = -Math.PI / 2;
    waterMesh.position.y = -1.6;
    group.add(waterMesh);

    // Wooden plank bridge deck
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(7.6, 0.24, SEGMENT_LENGTH),
      new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.82 })
    );
    deck.position.y = -0.12;
    deck.receiveShadow = true;
    group.add(deck);

    // Bridge side posts & rails
    const postMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9 });
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, SEGMENT_LENGTH), postMat);
      rail.position.set(side * 3.85, 0.95, 0);
      group.add(rail);
      for (let pz = -9; pz <= 9; pz += 6) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.2, 0.22), postMat);
        post.position.set(side * 3.85, 0.5, pz);
        group.add(post);
      }
    }
  } else {
    // Standard ground banks + path
    const leftBank = new THREE.Mesh(new THREE.PlaneGeometry(30, SEGMENT_LENGTH), bankMat);
    leftBank.rotation.x = -Math.PI / 2;
    leftBank.position.set(-19, -0.04, 0);
    const rightBank = leftBank.clone();
    rightBank.position.x = 19;
    group.add(leftBank, rightBank);

    const pathMat =
      type === "JUNGLE_TRAIL"
        ? new THREE.MeshStandardMaterial({ color: 0x78553a, roughness: 0.92 })
        : new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.82 });

    const road = new THREE.Mesh(new THREE.PlaneGeometry(7.8, SEGMENT_LENGTH), pathMat);
    road.rotation.x = -Math.PI / 2;
    road.receiveShadow = true;
    group.add(road);
  }

  // Flanking environment props (trees, temple pillars, cliff rocks)
  if (type !== "FOREST_BRIDGE") {
    for (let pz = -8; pz <= 8; pz += 8) {
      for (const side of [-1, 1]) {
        const xOffset = side * (5.6 + Math.random() * 2.8);
        let prop: THREE.Object3D;
        if (type === "ANCIENT_TEMPLE" || type === "ANCIENT_RUINS") {
          prop = Math.random() > 0.35 ? buildTemplePillar(4.8) : buildJungleTree(1.0);
        } else if (type === "MOUNTAIN_JUNGLE") {
          prop = Math.random() > 0.4 ? buildRockWall() : buildJungleTree(0.95);
        } else {
          prop = buildJungleTree(0.95 + Math.random() * 0.45);
        }
        prop.position.set(xOffset, 0, pz);
        group.add(prop);
      }
    }
  }

  return { type, group, waterMesh };
}
