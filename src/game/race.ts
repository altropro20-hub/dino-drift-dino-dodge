// Multiplayer race rules: seeded closed track, obstacles, car physics and lap counting. Pure, no DOM.
import { mulberry32, TAU, angleDiff } from "./engine";
import type { Difficulty, VehicleStats } from "./config";

export const TRACK_WIDTH = 210;
export const MIN_LAPS = 1;
export const MAX_LAPS = 10;
export const CHECKPOINTS = 4;
/** Fraction of speed kept after bumping an obstacle (forgiving, not a dead stop). */
export const OBSTACLE_KEEP = 0.8;
export const DRIFT_CHARGE_MIN = 0.35;
export const DRIFT_CHARGE_MAX = 1.5;
export const DRIFT_BOOST = 1.35;

/** Race progress in track samples, for comparing who is ahead. */
export function raceProgress(r: Racer, track: Track) {
  return r.lap * track.pts.length + nearestIndex(track, r.x, r.y).index;
}

/** Keeps races close: the trailing car gets up to +12% top speed, a far-ahead AI eases off. */
export function catchUpFactor(self: number, other: number, total: number, isAi: boolean) {
  const gap = (other - self) / total; // >0: self is behind
  if (gap > 0) return 1 + Math.min(0.12, gap * 0.4);
  return isAi ? Math.max(0.85, 1 + gap * 0.4) : 1;
}

export interface Obstacle { x: number; y: number; r: number; kind: "cone" | "rock" | "barrel" }
export interface Track { pts: { x: number; y: number }[]; obstacles: Obstacle[]; width: number }

export function clampLaps(n: number) {
  return Math.max(MIN_LAPS, Math.min(MAX_LAPS, Math.round(Number.isFinite(n) ? n : 3)));
}

export function generateTrack(seed: number): Track {
  const rng = mulberry32(seed >>> 0);
  const n = 14;
  const ctrl = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TAU;
    const r = 1300 + (rng() - 0.5) * 900;
    return { x: Math.cos(a) * r * 1.25, y: Math.sin(a) * r };
  });
  const pts: { x: number; y: number }[] = [];
  const seg = 16;
  for (let i = 0; i < n; i++) {
    const p0 = ctrl[(i - 1 + n) % n]!, p1 = ctrl[i]!, p2 = ctrl[(i + 1) % n]!, p3 = ctrl[(i + 2) % n]!;
    for (let s = 0; s < seg; s++) {
      const t = s / seg, t2 = t * t, t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number) =>
        0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      pts.push({ x: f(p0.x, p1.x, p2.x, p3.x), y: f(p0.y, p1.y, p2.y, p3.y) });
    }
  }
  const obstacles: Obstacle[] = [];
  const kinds: Obstacle["kind"][] = ["cone", "rock", "barrel"];
  for (let i = 12; i < pts.length - 8; i += 5 + Math.floor(rng() * 6)) {
    const a = pts[i]!, b = pts[(i + 1) % pts.length]!;
    const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
    const off = (rng() - 0.5) * (TRACK_WIDTH - 50);
    const kind = kinds[Math.floor(rng() * 3)]!;
    obstacles.push({ x: a.x - (dy / len) * off, y: a.y + (dx / len) * off, r: kind === "cone" ? 12 : kind === "rock" ? 22 : 16, kind });
  }
  return { pts, obstacles, width: TRACK_WIDTH };
}

export function nearestIndex(track: Track, x: number, y: number) {
  let best = 0, bd = Infinity, closestX = x, closestY = y;
  track.pts.forEach((p, i) => {
    const next = track.pts[(i + 1) % track.pts.length];
    if (!next) return;
    const dx = next.x - p.x, dy = next.y - p.y;
    const lengthSquared = dx * dx + dy * dy;
    const t = lengthSquared === 0 ? 0 : Math.max(0, Math.min(1, ((x - p.x) * dx + (y - p.y) * dy) / lengthSquared));
    const px = p.x + dx * t, py = p.y + dy * t;
    const d = (px - x) ** 2 + (py - y) ** 2;
    if (d < bd) {
      bd = d; best = (i + (t >= 0.5 ? 1 : 0)) % track.pts.length;
      closestX = px; closestY = py;
    }
  });
  return { index: best, dist: Math.sqrt(bd), x: closestX, y: closestY };
}

export interface Racer {
  x: number; y: number; vx: number; vy: number; angle: number;
  /** Next checkpoint to reach (1..CHECKPOINTS, where CHECKPOINTS = the start line). */
  nextCp: number;
  lap: number;
  finished: boolean;
  offTrack: boolean;
  /** Seconds of drifting stored; released as a speed boost. */
  driftCharge: number;
  /** Seconds of drift boost remaining. */
  boost: number;
}

export function startRacer(track: Track, slot: 0 | 1): Racer {
  const a = track.pts[0]!, b = track.pts[1]!;
  const ang = Math.atan2(b.y - a.y, b.x - a.x);
  const side = slot === 0 ? -45 : 45;
  return {
    x: a.x - Math.sin(ang) * side - Math.cos(ang) * 60,
    y: a.y + Math.cos(ang) * side - Math.sin(ang) * 60,
    vx: 0, vy: 0, angle: ang, nextCp: 1, lap: 0, finished: false, offTrack: false, driftCharge: 0, boost: 0,
  };
}

/** Advance checkpoints/laps from the nearest track sample index. Returns true when a lap was just completed. */
export function updateProgress(r: Racer, index: number, total: number, laps: number): boolean {
  if (r.finished) return false;
  const cpSize = total / CHECKPOINTS;
  const target = r.nextCp === CHECKPOINTS ? 0 : r.nextCp * cpSize;
  const window = cpSize * 0.35;
  const d = Math.abs(((index - target + total * 1.5) % total) - total / 2);
  if (d > window) return false;
  if (r.nextCp < CHECKPOINTS) { r.nextCp++; return false; }
  r.nextCp = 1;
  r.lap++;
  if (r.lap >= laps) r.finished = true;
  return true;
}

export interface RaceInput { steer: number; targetAngle: number | null; throttle: number; handbrake: boolean }

export function stepRacer(r: Racer, track: Track, stats: VehicleStats, input: RaceInput, dt: number, laps: number, catchUp = 1) {
  const speed = Math.hypot(r.vx, r.vy);
  const turn = input.targetAngle !== null
    ? Math.max(-1, Math.min(1, angleDiff(input.targetAngle, r.angle) * 5))
    : Math.max(-1, Math.min(1, input.steer));
  const tf = stats.minSpeed > 0 ? 1 : Math.max(0.25, Math.min(1, speed / 150));
  r.angle += turn * (input.handbrake ? stats.handbrakeTurnRate : stats.turnRate) * tf * dt;
  const fx = Math.cos(r.angle), fy = Math.sin(r.angle);
  let fwd = r.vx * fx + r.vy * fy;
  let lat = -r.vx * fy + r.vy * fx;
  // Drift-to-boost: holding drift at speed charges; releasing fires a boost.
  if (input.handbrake && speed > 120) r.driftCharge = Math.min(DRIFT_CHARGE_MAX, r.driftCharge + dt);
  else if (!input.handbrake && r.driftCharge > 0) {
    if (r.driftCharge >= DRIFT_CHARGE_MIN) r.boost = Math.max(r.boost, r.driftCharge * 1.2);
    r.driftCharge = 0;
  }
  r.boost = Math.max(0, r.boost - dt);
  const boostMul = r.boost > 0 ? DRIFT_BOOST : 1;
  const throttle = r.finished ? 0 : input.throttle;
  if (throttle < 0) fwd -= stats.brake * dt;
  else fwd += (input.handbrake ? stats.accel * 0.35 : stats.accel * throttle * boostMul) * dt;
  fwd *= Math.exp(-(input.handbrake ? 0.9 : 0.35) * dt);
  const near = nearestIndex(track, r.x, r.y);
  r.offTrack = near.dist > track.width / 2;
  const max = stats.maxSpeed * boostMul * catchUp;
  if (fwd > max) fwd -= Math.min(fwd - max, 900 * dt);
  if (fwd < stats.minSpeed) fwd = stats.minSpeed;
  lat *= Math.exp(-(input.handbrake ? stats.handbrakeGrip : stats.grip) * dt);
  r.vx = fx * fwd - fy * lat;
  r.vy = fy * fwd + fx * lat;
  r.x += r.vx * dt;
  r.y += r.vy * dt;
  let hit = false;
  for (const o of track.obstacles) {
    const dx = r.x - o.x, dy = r.y - o.y, d = Math.hypot(dx, dy), min = o.r + stats.radius;
    if (d < min && d > 0) {
      const nx = dx / d, ny = dy / d;
      r.x = o.x + nx * min; r.y = o.y + ny * min;
      const vn = r.vx * nx + r.vy * ny;
      if (vn < 0) { r.vx -= 1.3 * vn * nx; r.vy -= 1.6 * vn * ny; }
      r.vx *= OBSTACLE_KEEP; r.vy *= OBSTACLE_KEEP;
      hit = true;
    }
  }
  // Solid barriers on both sides: keep the whole vehicle inside the road,
  // including after an obstacle pushes it sideways. Preserve sliding along the rail.
  const edge = nearestIndex(track, r.x, r.y);
  const limit = Math.max(0, track.width / 2 - stats.radius);
  if (edge.dist > limit && edge.dist > 0) {
    const nx = (r.x - edge.x) / edge.dist, ny = (r.y - edge.y) / edge.dist;
    r.x = edge.x + nx * limit; r.y = edge.y + ny * limit;
    const outward = r.vx * nx + r.vy * ny;
    if (outward > 0) { r.vx -= 1.0 * outward * nx; r.vy -= 1.2 * outward * ny; }
    hit = true;
  }
  r.offTrack = false;
  const lapDone = updateProgress(r, nearestIndex(track, r.x, r.y).index, track.pts.length, laps);
  return { hit, lapDone };
}

const AI_SETTINGS: Record<Difficulty, { lookahead: number; throttle: number; wobble: number }> = {
  easy: { lookahead: 6, throttle: 0.78, wobble: 0.1 },
  normal: { lookahead: 8, throttle: 0.92, wobble: 0.045 },
  hard: { lookahead: 10, throttle: 1, wobble: 0 },
};

/** Follow the racing line, drifting through bends and steering around nearby obstacles. */
export function aiRaceInput(r: Racer, track: Track, difficulty: Difficulty, elapsed: number): RaceInput {
  const settings = AI_SETTINGS[difficulty];
  const near = nearestIndex(track, r.x, r.y);
  const speed = Math.hypot(r.vx, r.vy);
  const lookahead = settings.lookahead + Math.floor(speed / 180);
  const index = (near.index + lookahead) % track.pts.length;
  const target = { ...track.pts[index]! };
  const next = track.pts[(index + 1) % track.pts.length]!;
  const dx = next.x - target.x;
  const dy = next.y - target.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;

  // Move the aim point to the opposite side of an obstacle close to the racing line.
  for (const obstacle of track.obstacles) {
    const ox = obstacle.x - target.x;
    const oy = obstacle.y - target.y;
    const along = ox * (dx / len) + oy * (dy / len);
    const side = ox * nx + oy * ny;
    if (Math.abs(along) < 85 && Math.abs(side) < obstacle.r + 42) {
      const avoid = side >= 0 ? -1 : 1;
      target.x += nx * avoid * (obstacle.r + 55);
      target.y += ny * avoid * (obstacle.r + 55);
      break;
    }
  }

  const targetAngle = Math.atan2(target.y - r.y, target.x - r.x) + Math.sin(elapsed * 1.7) * settings.wobble;
  const bend = Math.abs(angleDiff(Math.atan2(dy, dx), r.angle));
  return {
    steer: 0,
    targetAngle,
    throttle: settings.throttle,
    handbrake: speed > 260 && bend > 0.55,
  };
}
