import { CAR, MAX_HEALTH, getLevelSettings, type Difficulty, type LevelSettings } from "./config";

export const TAU = Math.PI * 2;

export function angleDiff(a: number, b: number) {
  let d = (a - b) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Player {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  health: number;
  invuln: number;
  slip: number;
  braking: boolean;
  lastRear: { lx: number; ly: number; rx: number; ry: number } | null;
}

export type DinoKind = "raptor" | "trex";

export interface Dino {
  id: number;
  kind: DinoKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  radius: number;
  speedMul: number;
  turnMul: number;
  stun: number;
  anim: number;
  stepTimer: number;
  stepSide: number;
  age: number;
}

export interface Skid {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  life: number;
}

export type ParticleKind = "dust" | "fire" | "smoke" | "debris";

export interface Particle {
  kind: ParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
}

export interface Decal {
  kind: "footprint" | "crater";
  x: number;
  y: number;
  angle: number;
  life: number;
  maxLife: number;
  scale: number;
}

export interface FloatText {
  text: string;
  x: number;
  y: number;
  life: number;
  maxLife: number;
  big: boolean;
}

export type GameEvent =
  | { type: "clash"; x: number; y: number }
  | { type: "hit"; x: number; y: number; damage: number }
  | { type: "won" }
  | { type: "lost" };

export type GameStatus = "playing" | "won" | "lost";

export interface GameState {
  difficulty: Difficulty;
  level: number;
  settings: LevelSettings;
  player: Player;
  dinos: Dino[];
  nextId: number;
  crashes: number;
  target: number;
  status: GameStatus;
  time: number;
  spawnTimer: number;
  sinceSpawn: number;
  view: { w: number; h: number };
  cam: { x: number; y: number };
  skids: Skid[];
  particles: Particle[];
  decals: Decal[];
  texts: FloatText[];
  shake: number;
  events: GameEvent[];
  invincible: boolean;
  rng: () => number;
}

export interface InputState {
  /** Absolute world angle the player wants to face (touch joystick). */
  targetAngle: number | null;
  /** -1..1 keyboard steering, used when targetAngle is null. */
  steer: number;
  /** 1 = gas, -1 = brake. */
  throttle: number;
  handbrake: boolean;
}

export const NO_INPUT: InputState = { targetAngle: null, steer: 0, throttle: 1, handbrake: false };

export interface CreateOptions {
  view?: { w: number; h: number };
  seed?: number;
  demo?: boolean;
  initialDinos?: number;
}

export function createGame(
  difficulty: Difficulty,
  level: number,
  opts: CreateOptions = {},
): GameState {
  const settings = getLevelSettings(difficulty, level);
  const state: GameState = {
    difficulty,
    level,
    settings,
    player: {
      x: 0,
      y: 0,
      vx: 0,
      vy: -60,
      angle: -Math.PI / 2,
      health: MAX_HEALTH,
      invuln: 0,
      slip: 0,
      braking: false,
      lastRear: null,
    },
    dinos: [],
    nextId: 1,
    crashes: 0,
    target: opts.demo ? Number.POSITIVE_INFINITY : settings.target,
    status: "playing",
    time: 0,
    spawnTimer: settings.spawnEvery,
    sinceSpawn: 0,
    view: opts.view ?? { w: 700, h: 1200 },
    cam: { x: 0, y: 0 },
    skids: [],
    particles: [],
    decals: [],
    texts: [],
    shake: 0,
    events: [],
    invincible: !!opts.demo,
    rng: mulberry32(opts.seed ?? Math.floor(Math.random() * 1e9)),
  };
  const initial = opts.initialDinos ?? 2;
  for (let i = 0; i < initial; i++) spawnDino(state);
  return state;
}

export function setView(state: GameState, w: number, h: number) {
  state.view.w = w;
  state.view.h = h;
}

/** A point just outside one of the four corners of the visible area. */
export function spawnPoint(state: GameState) {
  const { w, h } = state.view;
  const { rng, cam } = state;
  const sx = rng() < 0.5 ? -1 : 1;
  const sy = rng() < 0.5 ? -1 : 1;
  const margin = 90 + rng() * 80;
  const slideX = rng() < 0.5;
  const jx = slideX ? rng() * w * 0.2 : 0;
  const jy = slideX ? 0 : rng() * h * 0.2;
  return {
    x: cam.x + sx * (w / 2 + margin - jx),
    y: cam.y + sy * (h / 2 + margin - jy),
  };
}

export function spawnDino(state: GameState, kind?: DinoKind) {
  const { rng, settings } = state;
  const k: DinoKind = kind ?? (rng() < settings.trexChance ? "trex" : "raptor");
  let pt = spawnPoint(state);
  for (let i = 0; i < 6; i++) {
    const clear = state.dinos.every((d) => Math.hypot(d.x - pt.x, d.y - pt.y) > 90);
    if (clear) break;
    pt = spawnPoint(state);
  }
  const angle = Math.atan2(state.player.y - pt.y, state.player.x - pt.x);
  const dino: Dino = {
    id: state.nextId++,
    kind: k,
    x: pt.x,
    y: pt.y,
    vx: 0,
    vy: 0,
    angle,
    radius: k === "trex" ? 30 : 20,
    speedMul: 0.92 + rng() * 0.16,
    turnMul: 0.9 + rng() * 0.2,
    stun: 0,
    anim: rng() * 10,
    stepTimer: 0,
    stepSide: 1,
    age: 0,
  };
  state.dinos.push(dino);
  state.sinceSpawn = 0;
  return dino;
}

function addParticle(state: GameState, p: Particle) {
  if (state.particles.length > 320) state.particles.shift();
  state.particles.push(p);
}

function addDecal(state: GameState, d: Decal) {
  if (state.decals.length > 360) {
    const idx = state.decals.findIndex((x) => x.kind === "footprint");
    state.decals.splice(idx >= 0 ? idx : 0, 1);
  }
  state.decals.push(d);
}

function updatePlayer(state: GameState, dt: number, input: InputState) {
  const p = state.player;
  const speed = Math.hypot(p.vx, p.vy);
  const turnFactor = clamp(speed / 150, 0.25, 1);
  let turn: number;
  if (input.targetAngle !== null) {
    turn = clamp(angleDiff(input.targetAngle, p.angle) * 5, -1, 1);
  } else {
    turn = clamp(input.steer, -1, 1);
  }
  const turnRate = (input.handbrake ? CAR.handbrakeTurnRate : CAR.turnRate) * turnFactor;
  p.angle += turn * turnRate * dt;

  const fx = Math.cos(p.angle);
  const fy = Math.sin(p.angle);
  let fwd = p.vx * fx + p.vy * fy;
  let lat = -p.vx * fy + p.vy * fx;

  if (input.throttle < 0) {
    fwd -= CAR.brake * dt;
    if (fwd < -120) fwd = -120;
  } else {
    fwd += (input.handbrake ? CAR.accel * 0.35 : CAR.accel * input.throttle) * dt;
  }
  fwd *= Math.exp(-(input.handbrake ? 0.9 : 0.35) * dt);
  if (fwd > CAR.maxSpeed) fwd = CAR.maxSpeed;
  lat *= Math.exp(-(input.handbrake ? CAR.handbrakeGrip : CAR.grip) * dt);

  p.vx = fx * fwd - fy * lat;
  p.vy = fy * fwd + fx * lat;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.slip = Math.abs(lat);
  p.braking = input.throttle < 0 || input.handbrake;
  if (p.invuln > 0) p.invuln -= dt;

  // Skid marks + drift dust
  const rx = p.x - fx * 14;
  const ry = p.y - fy * 14;
  const lx = rx - fy * 9;
  const ly = ry + fx * 9;
  const rrx = rx + fy * 9;
  const rry = ry - fx * 9;
  if (p.slip > 85 || (input.handbrake && speed > 120)) {
    if (p.lastRear) {
      state.skids.push({ x1: p.lastRear.lx, y1: p.lastRear.ly, x2: lx, y2: ly, life: 5 });
      state.skids.push({ x1: p.lastRear.rx, y1: p.lastRear.ry, x2: rrx, y2: rry, life: 5 });
      if (state.skids.length > 700) state.skids.splice(0, state.skids.length - 700);
    }
    p.lastRear = { lx, ly, rx: rrx, ry: rry };
    if (state.rng() < 0.5) {
      addParticle(state, {
        kind: "dust",
        x: state.rng() < 0.5 ? lx : rrx,
        y: state.rng() < 0.5 ? ly : rry,
        vx: -p.vx * 0.1 + (state.rng() - 0.5) * 40,
        vy: -p.vy * 0.1 + (state.rng() - 0.5) * 40,
        life: 0.7,
        maxLife: 0.7,
        size: 6 + state.rng() * 6,
      });
    }
  } else {
    p.lastRear = null;
  }
}

function updateDinos(state: GameState, dt: number) {
  const p = state.player;
  const s = state.settings;
  const chasing = state.status === "playing";
  const farLimit = Math.max(state.view.w, state.view.h) * 1.6;

  for (const d of state.dinos) {
    d.age += dt;
    const dist = Math.hypot(p.x - d.x, p.y - d.y);
    if (chasing && dist > farLimit) {
      // Lost track of you — sneak back in from a corner.
      const pt = spawnPoint(state);
      d.x = pt.x;
      d.y = pt.y;
      d.vx = 0;
      d.vy = 0;
      d.age = 0;
      d.angle = Math.atan2(p.y - d.y, p.x - d.x);
    }

    if (d.stun > 0 || !chasing) {
      d.stun -= dt;
      const damp = Math.exp(-2.2 * dt);
      d.vx *= damp;
      d.vy *= damp;
    } else {
      const lead = d.kind === "raptor" ? 0.35 : 0.15;
      const tx = p.x + p.vx * lead;
      const ty = p.y + p.vy * lead;
      const desired = Math.atan2(ty - d.y, tx - d.x);
      const maxTurn = s.dinoTurn * d.turnMul * (d.kind === "trex" ? 0.8 : 1) * dt;
      d.angle += clamp(angleDiff(desired, d.angle), -maxTurn, maxTurn);
      let target = s.dinoSpeed * d.speedMul * (d.kind === "trex" ? 0.88 : 1);
      if (dist > 900) target *= 1.3; // catch-up sprint
      const k = 1 - Math.exp(-2.2 * dt);
      d.vx += (Math.cos(d.angle) * target - d.vx) * k;
      d.vy += (Math.sin(d.angle) * target - d.vy) * k;
    }
    d.x += d.vx * dt;
    d.y += d.vy * dt;

    const spd = Math.hypot(d.vx, d.vy);
    d.anim += dt * (spd / 22);
    d.stepTimer -= dt * Math.min(1.4, spd / 200);
    if (d.stepTimer <= 0 && spd > 40) {
      d.stepTimer = d.kind === "trex" ? 0.24 : 0.16;
      d.stepSide *= -1;
      const off = d.kind === "trex" ? 11 : 7;
      addDecal(state, {
        kind: "footprint",
        x: d.x - Math.sin(d.angle) * off * d.stepSide,
        y: d.y + Math.cos(d.angle) * off * d.stepSide,
        angle: d.angle,
        life: 3.5,
        maxLife: 3.5,
        scale: d.kind === "trex" ? 1.5 : 1,
      });
    }
  }
}

function clash(state: GameState, a: Dino, b: Dino) {
  const x = (a.x + b.x) / 2;
  const y = (a.y + b.y) / 2;
  state.crashes += 1;
  const { rng } = state;
  for (let i = 0; i < 18; i++) {
    const ang = rng() * TAU;
    const sp = 60 + rng() * 260;
    addParticle(state, {
      kind: i % 3 === 0 ? "smoke" : "fire",
      x,
      y,
      vx: Math.cos(ang) * sp,
      vy: Math.sin(ang) * sp,
      life: 0.5 + rng() * 0.6,
      maxLife: 1.1,
      size: 8 + rng() * 12,
    });
  }
  for (let i = 0; i < 12; i++) {
    const ang = rng() * TAU;
    const sp = 120 + rng() * 260;
    addParticle(state, {
      kind: "debris",
      x,
      y,
      vx: Math.cos(ang) * sp,
      vy: Math.sin(ang) * sp,
      life: 0.6 + rng() * 0.5,
      maxLife: 1.1,
      size: 4 + rng() * 5,
    });
  }
  addDecal(state, {
    kind: "crater",
    x,
    y,
    angle: rng() * TAU,
    life: 14,
    maxLife: 14,
    scale: a.kind === "trex" || b.kind === "trex" ? 1.4 : 1,
  });
  state.texts.push({ text: "CLASH!", x, y, life: 1.1, maxLife: 1.1, big: false });
  state.shake = Math.max(state.shake, 16);
  state.events.push({ type: "clash", x, y });
}

function handleCollisions(state: GameState) {
  const dead = new Set<number>();
  const ds = state.dinos;
  for (let i = 0; i < ds.length; i++) {
    const a = ds[i];
    if (dead.has(a.id) || a.age < 0.4) continue;
    for (let j = i + 1; j < ds.length; j++) {
      const b = ds[j];
      if (dead.has(b.id) || b.age < 0.4) continue;
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (dist < a.radius + b.radius - 4) {
        dead.add(a.id);
        dead.add(b.id);
        clash(state, a, b);
        break;
      }
    }
  }
  if (dead.size) state.dinos = ds.filter((d) => !dead.has(d.id));

  const p = state.player;
  for (const d of state.dinos) {
    const dx = p.x - d.x;
    const dy = p.y - d.y;
    const dist = Math.hypot(dx, dy) || 1;
    const minD = d.radius + CAR.radius;
    if (dist >= minD) continue;
    const nx = dx / dist;
    const ny = dy / dist;
    // separate
    const push = minD - dist;
    p.x += nx * push * 0.6;
    p.y += ny * push * 0.6;
    d.x -= nx * push * 0.4;
    d.y -= ny * push * 0.4;
    if (p.invuln > 0 || d.stun > 0) continue;
    const damage = state.invincible
      ? 0
      : Math.round((d.kind === "trex" ? 28 : 16) * state.settings.damageMul);
    p.health = Math.max(0, p.health - damage);
    p.invuln = 1.1;
    p.vx += nx * 240;
    p.vy += ny * 240;
    d.vx = -nx * 260;
    d.vy = -ny * 260;
    d.stun = 0.9;
    state.shake = Math.max(state.shake, 10);
    if (damage > 0) {
      state.texts.push({ text: `-${damage}`, x: p.x, y: p.y - 30, life: 0.8, maxLife: 0.8, big: false });
    }
    state.events.push({ type: "hit", x: p.x, y: p.y, damage });
  }
}

function updateEffects(state: GameState, dt: number) {
  for (const s of state.skids) s.life -= dt;
  if (state.skids.length && state.skids[0].life <= 0) {
    state.skids = state.skids.filter((s) => s.life > 0);
  }
  for (const pt of state.particles) {
    pt.life -= dt;
    const drag = Math.exp(-3 * dt);
    pt.vx *= drag;
    pt.vy *= drag;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
  }
  state.particles = state.particles.filter((pt) => pt.life > 0);
  for (const d of state.decals) d.life -= dt;
  state.decals = state.decals.filter((d) => d.life > 0);
  for (const t of state.texts) {
    t.life -= dt;
    t.y -= 40 * dt;
  }
  state.texts = state.texts.filter((t) => t.life > 0);
  state.shake *= Math.exp(-8 * dt);
}

function updateCamera(state: GameState, dt: number) {
  const p = state.player;
  const tx = p.x + p.vx * 0.3;
  const ty = p.y + p.vy * 0.3;
  const k = 1 - Math.exp(-4 * dt);
  state.cam.x += (tx - state.cam.x) * k;
  state.cam.y += (ty - state.cam.y) * k;
}

export function step(state: GameState, rawDt: number, input: InputState) {
  const dt = Math.min(rawDt, 1 / 30);
  state.time += dt;
  state.sinceSpawn += dt;

  if (state.status === "playing") {
    updatePlayer(state, dt, input);
  } else {
    updatePlayer(state, dt, { targetAngle: null, steer: 0, throttle: -1, handbrake: false });
  }
  updateDinos(state, dt);

  if (state.status === "playing") {
    handleCollisions(state);

    state.spawnTimer -= dt;
    const alive = state.dinos.length;
    const needMore = alive < 2 && state.sinceSpawn > 0.8;
    if (needMore || (state.spawnTimer <= 0 && alive < state.settings.maxDinos)) {
      spawnDino(state);
      state.spawnTimer = state.settings.spawnEvery * (0.75 + state.rng() * 0.5);
    }

    if (state.crashes >= state.target) {
      state.status = "won";
      state.events.push({ type: "won" });
      state.texts.push({
        text: "LEVEL CLEAR!",
        x: state.player.x,
        y: state.player.y - 60,
        life: 2,
        maxLife: 2,
        big: true,
      });
    } else if (state.player.health <= 0) {
      state.status = "lost";
      state.events.push({ type: "lost" });
    }
  }

  updateEffects(state, dt);
  updateCamera(state, dt);
}
