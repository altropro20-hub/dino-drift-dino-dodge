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

function plant(ctx: CanvasRenderingContext2D, T: ThemeColors, rng: () => number, x: number, y: number, r: number) {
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

function rock(ctx: CanvasRenderingContext2D, T: ThemeColors, rng: () => number, x: number, y: number, r: number) {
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

function tuft(ctx: CanvasRenderingContext2D, T: ThemeColors, rng: () => number, x: number, y: number) {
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

function cloud(ctx: CanvasRenderingContext2D, T: ThemeColors, rng: () => number, x: number, y: number, r: number) {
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
