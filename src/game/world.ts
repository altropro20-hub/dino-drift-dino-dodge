import { mulberry32, TAU } from "./engine";
import { PALETTE } from "./palette";

export const CHUNK = 512;

const cache = new Map<string, HTMLCanvasElement>();
const MAX_CACHE = 64;

function hash(cx: number, cy: number) {
  return (Math.imul(cx, 73856093) ^ Math.imul(cy, 19349663) ^ 0x5bd1e995) >>> 0;
}

function blob(ctx: CanvasRenderingContext2D, rng: () => number, x: number, y: number, r: number) {
  const pts = 9;
  ctx.beginPath();
  const radii = Array.from({ length: pts }, () => r * (0.75 + rng() * 0.3));
  for (let i = 0; i <= pts; i++) {
    const a = (i / pts) * TAU;
    const a2 = ((i + 0.5) / pts) * TAU;
    const r1 = radii[i % pts];
    const r2 = radii[(i + 1) % pts];
    const px = x + Math.cos(a) * r1;
    const py = y + Math.sin(a) * r1;
    if (i === 0) ctx.moveTo(px, py);
    else {
      const mr = (r1 + radii[(i - 1 + pts) % pts]) / 2;
      const prevA = ((i - 0.5) / pts) * TAU;
      ctx.quadraticCurveTo(x + Math.cos(prevA) * mr * 1.08, y + Math.sin(prevA) * mr * 1.08, px, py);
    }
    void a2;
    void r2;
  }
  ctx.closePath();
}

function plant(ctx: CanvasRenderingContext2D, rng: () => number, x: number, y: number, r: number) {
  const leaves = 9 + Math.floor(rng() * 7);
  const layers: [string, number][] = [
    [PALETTE.leafDark, 1],
    [PALETTE.leafMid, 0.8],
    [PALETTE.leafLight, 0.55],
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

function rock(ctx: CanvasRenderingContext2D, rng: () => number, x: number, y: number, r: number) {
  const n = 6 + Math.floor(rng() * 3);
  const rot = rng() * TAU;
  const pts = Array.from({ length: n }, (_, i) => {
    const a = rot + (i / n) * TAU;
    const rr = r * (0.7 + rng() * 0.35);
    return [x + Math.cos(a) * rr, y + Math.sin(a) * rr] as const;
  });
  ctx.fillStyle = PALETTE.rock;
  ctx.beginPath();
  pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.rockLight;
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

function tuft(ctx: CanvasRenderingContext2D, rng: () => number, x: number, y: number) {
  ctx.strokeStyle = PALETTE.grass;
  ctx.lineWidth = 2.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  for (let i = -1; i <= 1; i++) {
    ctx.moveTo(x + i * 3, y);
    ctx.lineTo(x + i * 6 + (rng() - 0.5) * 3, y - 9 - rng() * 5);
  }
  ctx.stroke();
}

function buildChunk(cx: number, cy: number) {
  const c = document.createElement("canvas");
  c.width = CHUNK;
  c.height = CHUNK;
  const ctx = c.getContext("2d")!;
  const rng = mulberry32(hash(cx, cy));
  const inside = (r: number) => r + 6 + rng() * (CHUNK - 2 * (r + 6));

  const patches = Math.floor(rng() * 3);
  for (let i = 0; i < patches; i++) {
    const r = 60 + rng() * 120;
    ctx.fillStyle = rng() < 0.5 ? PALETTE.patch : PALETTE.patchDeep;
    blob(ctx, rng, inside(r), inside(r), r);
    ctx.fill();
  }
  const tufts = 3 + Math.floor(rng() * 6);
  for (let i = 0; i < tufts; i++) tuft(ctx, rng, inside(14), inside(14));
  const rocks = Math.floor(rng() * 3);
  for (let i = 0; i < rocks; i++) {
    const r = 8 + rng() * 18;
    rock(ctx, rng, inside(r), inside(r), r);
  }
  if (rng() < 0.55) {
    const r = 45 + rng() * 60;
    plant(ctx, rng, inside(r), inside(r), r);
  }
  if (rng() < 0.4) {
    const r = 20 + rng() * 18;
    plant(ctx, rng, inside(r), inside(r), r);
  }
  return c;
}

export function getChunk(cx: number, cy: number) {
  const key = `${cx},${cy}`;
  let c = cache.get(key);
  if (c) {
    cache.delete(key);
    cache.set(key, c);
    return c;
  }
  c = buildChunk(cx, cy);
  cache.set(key, c);
  if (cache.size > MAX_CACHE) {
    const first = cache.keys().next().value;
    if (first !== undefined) cache.delete(first);
  }
  return c;
}
