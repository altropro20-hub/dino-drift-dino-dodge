import { mulberry32, TAU } from "./engine";
import type { ThemeId } from "./config";
import { THEMES, type ThemeColors } from "./palette";

export const CHUNK = 512;

const cache = new Map<string, HTMLCanvasElement>();
const MAX_CACHE = 64;

function hash(cx: number, cy: number) {
  return (Math.imul(cx, 73856093) ^ Math.imul(cy, 19349663) ^ 0x5bd1e995) >>> 0;
}

function blob(ctx: CanvasRenderingContext2D, rng: () => number, x: number, y: number, r: number) {
  // Smooth closed curve through midpoints of a wobbly polygon.
  const n = 9;
  const pts = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TAU;
    const rr = r * (0.72 + rng() * 0.3);
    return [x + Math.cos(a) * rr, y + Math.sin(a) * rr] as const;
  });
  const mid = (i: number) => {
    const [ax, ay] = pts[i % n]!;
    const [bx, by] = pts[(i + 1) % n]!;
    return [(ax + bx) / 2, (ay + by) / 2] as const;
  };
  ctx.beginPath();
  const [sx, sy] = mid(0);
  ctx.moveTo(sx, sy);
  for (let i = 1; i <= n; i++) {
    const [cx, cy] = pts[i % n]!;
    const [mx, my] = mid(i);
    ctx.quadraticCurveTo(cx, cy, mx, my);
  }
  ctx.closePath();
}

function plant(
  ctx: CanvasRenderingContext2D,
  T: ThemeColors,
  rng: () => number,
  x: number,
  y: number,
  r: number,
) {
  const leaves = 9 + Math.floor(rng() * 7);
  const layers: [string, number][] = [
    [T.leafDark, 1],
    [T.leafMid, 0.8],
    [T.leafLight, 0.55],
  ];
  for (const [color, scale] of layers) {
    ctx.fillStyle = color;
    const off = rng() * TAU;
    for (let i = 0; i < leaves; i++) {
      const a = off + (i / leaves) * TAU + (rng() - 0.5) * 0.3;
      const len = r * scale * (0.7 + rng() * 0.35);
      const w = len * 0.22;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(len * 0.45, -w, len, 0);
      ctx.quadraticCurveTo(len * 0.45, w, 0, 0);
      ctx.fill();
      ctx.restore();
    }
  }
}

function rock(
  ctx: CanvasRenderingContext2D,
  T: ThemeColors,
  rng: () => number,
  x: number,
  y: number,
  r: number,
) {
  const n = 6 + Math.floor(rng() * 3);
  const rot = rng() * TAU;
  const pts = Array.from({ length: n }, (_, i) => {
    const a = rot + (i / n) * TAU;
    const rr = r * (0.7 + rng() * 0.35);
    return [x + Math.cos(a) * rr, y + Math.sin(a) * rr] as const;
  });
  ctx.fillStyle = T.rock;
  ctx.beginPath();
  pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = T.rockLight;
  ctx.beginPath();
  pts.forEach(([px, py], i) => {
    const qx = x + (px - x) * 0.55 - r * 0.12;
    const qy = y + (py - y) * 0.55 - r * 0.12;
    if (i) ctx.lineTo(qx, qy);
    else ctx.moveTo(qx, qy);
  });
  ctx.closePath();
  ctx.fill();
}

function tuft(
  ctx: CanvasRenderingContext2D,
  T: ThemeColors,
  rng: () => number,
  x: number,
  y: number,
) {
  ctx.strokeStyle = T.grass;
  ctx.lineWidth = 2.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  for (let i = -1; i <= 1; i++) {
    ctx.moveTo(x + i * 3, y);
    ctx.lineTo(x + i * 6 + (rng() - 0.5) * 3, y - 9 - rng() * 5);
  }
  ctx.stroke();
}

function cloud(
  ctx: CanvasRenderingContext2D,
  T: ThemeColors,
  rng: () => number,
  x: number,
  y: number,
  r: number,
) {
  const puffs = Array.from({ length: 4 + Math.floor(rng() * 3) }, () => ({
    x: x + (rng() - 0.5) * r * 1.6,
    y: y + (rng() - 0.5) * r * 0.8,
    r: r * (0.45 + rng() * 0.35),
  }));
  for (const [color, dy, k] of [
    [T.leafDark, r * 0.12, 1],
    [T.leafMid, 0, 0.95],
    [T.leafLight, -r * 0.08, 0.75],
  ] as const) {
    ctx.fillStyle = color;
    for (const p of puffs) {
      ctx.beginPath();
      ctx.arc(p.x, p.y + dy, p.r * k, 0, TAU);
      ctx.fill();
    }
  }
}

function moonScenery(
  ctx: CanvasRenderingContext2D,
  T: ThemeColors,
  rng: () => number,
  inside: (r: number) => number,
) {
  for (let i = 0; i < 3; i++) {
    const r = 18 + rng() * 38;
    const x = inside(r);
    const y = inside(r);
    ctx.fillStyle = T.patchDeep;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.72, rng() * TAU, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = T.rockLight;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = T.rock;
    ctx.beginPath();
    ctx.ellipse(x + r * 0.12, y + r * 0.1, r * 0.55, r * 0.35, 0, 0, TAU);
    ctx.fill();
  }
  for (let i = 0; i < 4; i++) {
    const r = 4 + rng() * 8;
    rock(ctx, T, rng, inside(r), inside(r), r);
  }
}

function lavaScenery(
  ctx: CanvasRenderingContext2D,
  T: ThemeColors,
  rng: () => number,
  inside: (r: number) => number,
) {
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (let i = 0; i < 3; i++) {
    const x = inside(30);
    const y = inside(30);
    ctx.beginPath();
    ctx.moveTo(x - 45, y + 30);
    for (let j = 0; j < 6; j++) ctx.lineTo(x - 45 + j * 20, y + 30 - j * 12 + (rng() - 0.5) * 28);
    ctx.strokeStyle = T.leafDark;
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.strokeStyle = T.leafMid;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.strokeStyle = T.leafLight;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  for (let i = 0; i < 4; i++) {
    const r = 8 + rng() * 16;
    rock(ctx, T, rng, inside(r), inside(r), r);
  }
}

function candyScenery(
  ctx: CanvasRenderingContext2D,
  T: ThemeColors,
  rng: () => number,
  inside: (r: number) => number,
) {
  for (let i = 0; i < 4; i++) {
    const r = 11 + rng() * 13;
    const x = inside(r);
    const y = inside(r * 2);
    ctx.strokeStyle = T.grass;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, y + r * 0.6);
    ctx.lineTo(x, y + r * 2.2);
    ctx.stroke();
    ctx.fillStyle = i % 2 ? T.leafMid : T.rockLight;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = T.leafLight;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.58, 0.3, Math.PI * 1.7);
    ctx.stroke();
  }
  for (let i = 0; i < 3; i++) {
    const r = 8 + rng() * 10;
    ctx.fillStyle = i % 2 ? T.rock : T.leafMid;
    blob(ctx, rng, inside(r), inside(r), r);
    ctx.fill();
  }
}

function neonScenery(ctx: CanvasRenderingContext2D, T: ThemeColors, rng: () => number) {
  ctx.strokeStyle = T.grass;
  ctx.globalAlpha = 0.18;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let p = 0; p <= CHUNK; p += 64) {
    ctx.moveTo(p, 0);
    ctx.lineTo(p, CHUNK);
    ctx.moveTo(0, p);
    ctx.lineTo(CHUNK, p);
  }
  ctx.stroke();
  ctx.globalAlpha = 0.75;
  for (let i = 0; i < 4; i++) {
    const x = 35 + rng() * (CHUNK - 90);
    const y = 35 + rng() * (CHUNK - 90);
    const w = 18 + rng() * 30;
    ctx.strokeStyle = i % 2 ? T.leafLight : T.rockLight;
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, w, w * 0.6);
    ctx.fillStyle = T.leafMid;
    ctx.fillRect(x + 5, y + 5, 4, 4);
  }
  ctx.globalAlpha = 1;
}

function fantasyScenery(
  ctx: CanvasRenderingContext2D,
  T: ThemeColors,
  rng: () => number,
  inside: (r: number) => number,
) {
  for (let i = 0; i < 4; i++) {
    const x = inside(65);
    const y = inside(65);
    const r = 20 + rng() * 20;
    ctx.save();
    ctx.translate(x, y);
    if (T.decoration === "crystal") {
      for (let j = -1; j <= 1; j++) {
        ctx.save();
        ctx.translate(j * r * 0.45, Math.abs(j) * 12);
        ctx.rotate(j * 0.35);
        ctx.fillStyle = T.leafMid;
        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.lineTo(r * 0.3, -r * 0.5);
        ctx.lineTo(r * 0.25, r * 0.5);
        ctx.lineTo(-r * 0.25, r * 0.5);
        ctx.lineTo(-r * 0.3, -r * 0.5);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = T.leafLight;
        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.lineTo(0, r * 0.5);
        ctx.lineTo(-r * 0.25, r * 0.5);
        ctx.lineTo(-r * 0.3, -r * 0.5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    } else if (T.decoration === "enchanted") {
      plant(ctx, T, rng, 0, 0, r * 1.4);
      for (let j = 0; j < 9; j++) {
        const a = (j / 9) * TAU;
        ctx.fillStyle = T.grass;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * (r + 12), Math.sin(a) * (r + 12), 2.5, 0, TAU);
        ctx.fill();
      }
    } else if (T.decoration === "ruins") {
      ctx.rotate(rng() * TAU);
      ctx.fillStyle = T.leafDark;
      ctx.fillRect(-13, -r, 26, r * 1.7);
      ctx.fillStyle = T.rockLight;
      ctx.fillRect(-17, -r - 5, 34, 9);
      ctx.fillRect(-17, r * 0.7, 34, 9);
      ctx.fillStyle = T.leafMid;
      ctx.fillRect(-10, -r + 4, 6, r * 1.5);
      rock(ctx, T, rng, 30, 20, 12);
    } else {
      ctx.fillStyle = T.leafLight;
      ctx.fillRect(-6, 0, 12, r);
      ctx.fillStyle = T.leafDark;
      ctx.beginPath();
      ctx.ellipse(0, 0, r, r * 0.7, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = T.leafMid;
      ctx.beginPath();
      ctx.ellipse(0, -4, r * 0.95, r * 0.65, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = T.leafLight;
      for (const [dx, dy] of [
        [-0.4, -0.2],
        [0.3, -0.3],
        [0, 0.2],
      ]) {
        if (dx === undefined || dy === undefined) continue;
        ctx.beginPath();
        ctx.arc(dx * r, dy * r - 4, r * 0.13, 0, TAU);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}

function buildChunk(cx: number, cy: number, theme: ThemeId) {
  const T = THEMES[theme];
  const c = document.createElement("canvas");
  c.width = CHUNK;
  c.height = CHUNK;
  const ctx = c.getContext("2d")!;
  const rng = mulberry32(hash(cx, cy));
  const inside = (r: number) => r + 6 + rng() * (CHUNK - 2 * (r + 6));
  ctx.fillStyle = T.ground;
  ctx.fillRect(0, 0, CHUNK, CHUNK);

  const patches = Math.floor(rng() * 3);
  for (let i = 0; i < patches; i++) {
    const r = 60 + rng() * 120;
    ctx.fillStyle = rng() < 0.5 ? T.patch : T.patchDeep;
    blob(ctx, rng, inside(r), inside(r), r);
    ctx.fill();
  }
  if (T.clouds) {
    const n = rng() < 0.6 ? 1 : 2;
    for (let i = 0; i < n; i++) {
      const r = 40 + rng() * 50;
      cloud(ctx, T, rng, inside(r * 1.3), inside(r), r);
    }
    return c;
  }
  if (T.decoration === "craters") {
    moonScenery(ctx, T, rng, inside);
    return c;
  }
  if (T.decoration === "lava") {
    lavaScenery(ctx, T, rng, inside);
    return c;
  }
  if (T.decoration === "candy") {
    candyScenery(ctx, T, rng, inside);
    return c;
  }
  if (T.decoration === "neon") {
    neonScenery(ctx, T, rng);
    return c;
  }
  if (
    T.decoration === "crystal" ||
    T.decoration === "enchanted" ||
    T.decoration === "ruins" ||
    T.decoration === "mushroom"
  ) {
    fantasyScenery(ctx, T, rng, inside);
    return c;
  }
  const tufts = 3 + Math.floor(rng() * 6);
  for (let i = 0; i < tufts; i++) tuft(ctx, T, rng, inside(14), inside(14));
  const rocks = Math.floor(rng() * 3);
  for (let i = 0; i < rocks; i++) {
    const r = 8 + rng() * 18;
    rock(ctx, T, rng, inside(r), inside(r), r);
  }
  if (rng() < 0.55) {
    const r = 45 + rng() * 60;
    plant(ctx, T, rng, inside(r), inside(r), r);
  }
  if (rng() < 0.4) {
    const r = 20 + rng() * 18;
    plant(ctx, T, rng, inside(r), inside(r), r);
  }
  return c;
}

export function getChunk(cx: number, cy: number, theme: ThemeId = "jungle") {
  const key = `${theme}:${cx},${cy}`;
  let c = cache.get(key);
  if (c) {
    cache.delete(key);
    cache.set(key, c);
    return c;
  }
  c = buildChunk(cx, cy, theme);
  cache.set(key, c);
  if (cache.size > MAX_CACHE) {
    const first = cache.keys().next().value;
    if (first !== undefined) cache.delete(first);
  }
  return c;
}
