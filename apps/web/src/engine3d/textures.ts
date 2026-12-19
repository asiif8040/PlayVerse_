"use client";

import * as THREE from "three";

const textureCache = new Map<string, THREE.CanvasTexture>();

function makeCanvasTexture(
  key: string,
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const existing = textureCache.get(key);
  if (existing) return existing;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  draw(ctx, width, height);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}

export function getAsphaltTexture(lanes = 3, repeatY = 12): THREE.CanvasTexture {
  return makeCanvasTexture(
    `asphalt-${lanes}-${repeatY}`,
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = "#1f242d";
      ctx.fillRect(0, 0, w, h);
      // Subtle aggregate grain
      for (let i = 0; i < 3200; i++) {
        const x = Math.random() * w;
        const y = Math.random() * h;
        const v = 25 + Math.floor(Math.random() * 28);
        ctx.fillStyle = `rgb(${v},${v + 3},${v + 8})`;
        ctx.fillRect(x, y, 2, 2);
      }
      // Edge lines
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(14, 0, 8, h);
      ctx.fillRect(w - 22, 0, 8, h);
      // Dashed lane dividers
      ctx.fillStyle = "#facc15";
      for (let l = 1; l < lanes; l++) {
        const lx = (w / lanes) * l - 4;
        for (let y = 16; y < h; y += 96) {
          ctx.fillRect(lx, y, 8, 52);
        }
      }
    },
    1,
    repeatY
  );
}

export function getParkingLotTexture(): THREE.CanvasTexture {
  return makeCanvasTexture(
    "parking-lot",
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = "#262c36";
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 2500; i++) {
        const v = 32 + Math.floor(Math.random() * 20);
        ctx.fillStyle = `rgb(${v},${v + 4},${v + 9})`;
        ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
      }
    },
    4,
    4
  );
}

export function getTempleStoneTexture(repeatY = 10): THREE.CanvasTexture {
  return makeCanvasTexture(
    `temple-stone-${repeatY}`,
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = "#4b463d";
      ctx.fillRect(0, 0, w, h);
      // Stone blocks
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 4; c++) {
          const x = c * 128 + (r % 2 === 0 ? 0 : 64);
          const y = r * 64;
          const shade = 64 + ((r * 7 + c * 13) % 24);
          ctx.fillStyle = `rgb(${shade + 8}, ${shade + 4}, ${shade - 4})`;
          ctx.fillRect((x % w) + 3, y + 3, 122, 58);
        }
      }
      // Moss accents
      ctx.fillStyle = "rgba(34, 197, 94, 0.16)";
      for (let i = 0; i < 60; i++) {
        ctx.beginPath();
        ctx.arc(Math.random() * w, Math.random() * h, 4 + Math.random() * 10, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    1,
    repeatY
  );
}

export function getGrassTexture(repeat = 8): THREE.CanvasTexture {
  return makeCanvasTexture(
    `grass-${repeat}`,
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = "#143820";
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 1600; i++) {
        ctx.fillStyle = Math.random() > 0.5 ? "#1c4d2b" : "#0e2916";
        ctx.fillRect(Math.random() * w, Math.random() * h, 3, 5);
      }
    },
    repeat,
    repeat
  );
}

export function getWoodTexture(tint = "#8b5a2b"): THREE.CanvasTexture {
  return makeCanvasTexture(
    `wood-${tint}`,
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = tint;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "rgba(0,0,0,0.12)";
      for (let y = 0; y < h; y += 10) {
        ctx.fillRect(0, y, w, 2 + Math.random() * 3);
      }
    },
    1,
    1
  );
}
