import {
  BLOCKER,
  CAR,
  CHASERS,
  MAX_HEALTH,
  PICKUPS,
  VEHICLES,
  getLevelSettings,
  type ChaserConfig,
  type ChaserId,
  type Difficulty,
  type LevelSettings,
  type ThemeId,
  type VehicleId,
  type VehicleStats,
} from "./config";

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

/** Small or big variant of whatever chases you ("raptor" = small, "trex" = big). */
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
  /** Bullet hits left before it goes down. */
  hp: number;
  /** "block" hunters (Hard) come at you from the front and aim far ahead of you. */
  role: "chase" | "block";
}

export type PickupKind = "coin" | "gun" | "ammo" | "magnet" | "nitro" | "shield";

export interface Pickup {
  id: number;
  kind: PickupKind;
  x: number;
  y: number;
  age: number;
}

export interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
}

export interface Gun {
  has: boolean;
  ammo: number;
  cooldown: number;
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
  | { type: "coin" }
  | { type: "gun" }
  | { type: "magnet" }
  | { type: "nitro" }
  | { type: "shield" }
  | { type: "shieldBreak"; x: number; y: number }
  | { type: "ammo"; amount: number }
  | { type: "shoot" }
  | { type: "empty" }
  | { type: "kill"; x: number; y: number }
  | { type: "won" }
  | { type: "lost" };

export type GameStatus = "playing" | "won" | "lost";

export interface GameState {
  difficulty: Difficulty;
  level: number;
  settings: LevelSettings;
  vehicle: VehicleId;
  theme: ThemeId;
  stats: VehicleStats;
  chaserId: ChaserId;
  chaser: ChaserConfig;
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
  pickups: Pickup[];
  bullets: Bullet[];
  /** Coins collected this level. */
  coins: number;
  gun: Gun;
  coinTimer: number;
  gunTimer: number;
  ammoTimer: number;
  /** Seconds of coin magnet left. */
  magnet: number;
  magnetTimer: number;
  /** Seconds of nitro boost left. */
  nitro: number;
  nitroTimer: number;
  /** True while a shield is ready to absorb one hit. */
  shield: boolean;
  shieldTimer: number;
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
  /** Hold to shoot (only does something once you have the gun). */
  fire: boolean;
}

export const NO_INPUT: InputState = {
  targetAngle: null,
  steer: 0,
  throttle: 1,
  handbrake: false,
  fire: false,
};

export interface CreateOptions {
  view?: { w: number; h: number };
  seed?: number;
  demo?: boolean;
  initialDinos?: number;
  initialCoins?: number;
  vehicle?: VehicleId;
  theme?: ThemeId;
}

export function createGame(
  difficulty: Difficulty,
  level: number,
  opts: CreateOptions = {},
): GameState {
  const settings = getLevelSettings(difficulty, level);
  const vehicle = opts.vehicle ?? "car";
  const vc = VEHICLES[vehicle];
  const state: GameState = {
    difficulty,
    level,
    settings,
    vehicle,
    theme: opts.theme ?? vc.theme,
    stats: vc.stats,
    chaserId: vc.chaser,
    chaser: CHASERS[vc.chaser],
    player: {
      x: 0,
      y: 0,
      vx: 0,
      vy: -Math.max(60, vc.stats.minSpeed),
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
    pickups: [],
    bullets: [],
    coins: 0,
    gun: { has: false, ammo: 0, cooldown: 0 },
    coinTimer: PICKUPS.coinEvery,
    gunTimer: PICKUPS.gunDelay,
    ammoTimer: PICKUPS.ammoEvery,
    magnet: 0,
    magnetTimer: PICKUPS.magnetEvery,
    nitro: 0,
    nitroTimer: PICKUPS.nitroEvery,
    shield: false,
    shieldTimer: PICKUPS.shieldEvery,
    invincible: !!opts.demo,
    rng: mulberry32(opts.seed ?? Math.floor(Math.random() * 1e9)),
  };
  const initial = opts.initialDinos ?? 2;
  for (let i = 0; i < initial; i++) spawnDino(state);
  const coins = opts.initialCoins ?? 4;
  for (let i = 0; i < coins; i++) spawnPickup(state, "coin");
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

/** A point off-screen straight ahead of where the car is heading. */
export function spawnAheadPoint(state: GameState) {
  const { w, h } = state.view;
  const { rng, player: p } = state;
  const spd = Math.hypot(p.vx, p.vy);
  const heading = spd > 30 ? Math.atan2(p.vy, p.vx) : p.angle;
  const dist = Math.hypot(w, h) / 2 + 80 + rng() * 80;
  const side = (rng() - 0.5) * Math.min(w, h) * 0.7;
  return {
    x: p.x + Math.cos(heading) * dist - Math.sin(heading) * side,
    y: p.y + Math.sin(heading) * dist + Math.cos(heading) * side,
  };
}

export function spawnDino(state: GameState, kind?: DinoKind, role?: Dino["role"]) {
  const { rng, settings, chaser } = state;
  const k: DinoKind = kind ?? (rng() < settings.trexChance ? "trex" : "raptor");
  const r: Dino["role"] = role ?? (settings.blockerShare > 0 && rng() < settings.blockerShare ? "block" : "chase");
  const pick = () => (r === "block" ? spawnAheadPoint(state) : spawnPoint(state));
  let pt = pick();
  for (let i = 0; i < 6; i++) {
    const clear = state.dinos.every((d) => Math.hypot(d.x - pt.x, d.y - pt.y) > 90);
    if (clear) break;
    pt = pick();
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
    radius: chaser.radius[k === "trex" ? 1 : 0],
    speedMul: 0.92 + rng() * 0.16,
    turnMul: 0.9 + rng() * 0.2,
    stun: 0,
    anim: rng() * 10,
    stepTimer: 0,
    stepSide: 1,
    age: 0,
    hp: k === "trex" ? 2 : 1,
    role: r,
  };
  state.dinos.push(dino);
  state.sinceSpawn = 0;
  return dino;
}

/** Drop a pickup somewhere around the car (coins can be further out than the gun). */
export function spawnPickup(state: GameState, kind: PickupKind) {
  const { rng, player: p } = state;
  const reach = Math.max(state.view.w, state.view.h) / 2;
  const minD = kind === "coin" ? 220 : 300;
  const maxD = kind === "coin" ? reach * 0.95 : reach + 120;
  // Coins mostly land ahead of the car so you drive into them.
  const heading = Math.hypot(p.vx, p.vy) > 60 ? Math.atan2(p.vy, p.vx) : p.angle;
  const a = kind === "coin" && rng() < 0.8 ? heading + (rng() - 0.5) * 1.6 : rng() * TAU;
  const r = minD + rng() * (maxD - minD);
  const pk: Pickup = {
    id: state.nextId++,
    kind,
    x: p.x + Math.cos(a) * r,
    y: p.y + Math.sin(a) * r,
    age: 0,
  };
  state.pickups.push(pk);
  return pk;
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
  const boost = state.nitro > 0 ? PICKUPS.nitroBoost : 1;
  const CARS = { ...state.stats, maxSpeed: state.stats.maxSpeed * boost, accel: state.stats.accel * boost };
  const speed = Math.hypot(p.vx, p.vy);
  const turnFactor = clamp(speed / 150, 0.25, 1);
  let turn: number;
  if (input.targetAngle !== null) {
    turn = clamp(angleDiff(input.targetAngle, p.angle) * 5, -1, 1);
  } else {
    turn = clamp(input.steer, -1, 1);
  }
  const turnFactor2 = CARS.minSpeed > 0 ? 1 : turnFactor;
  const turnRate = (input.handbrake ? CARS.handbrakeTurnRate : CARS.turnRate) * turnFactor2;
  p.angle += turn * turnRate * dt;

  const fx = Math.cos(p.angle);
  const fy = Math.sin(p.angle);
  let fwd = p.vx * fx + p.vy * fy;
  let lat = -p.vx * fy + p.vy * fx;

  if (input.throttle < 0) {
    fwd -= CARS.brake * dt;
  } else {
    fwd += (input.handbrake ? CARS.accel * 0.35 : CARS.accel * input.throttle) * dt;
  }
  fwd *= Math.exp(-(input.handbrake ? 0.9 : 0.35) * dt);
  if (fwd > CARS.maxSpeed) fwd = CARS.maxSpeed;
  if (fwd < CARS.minSpeed) fwd = CARS.minSpeed;
  lat *= Math.exp(-(input.handbrake ? CARS.handbrakeGrip : CARS.grip) * dt);

  p.vx = fx * fwd - fy * lat;
  p.vy = fy * fwd + fx * lat;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.slip = Math.abs(lat);
  p.braking = input.throttle < 0 || input.handbrake;
  if (p.invuln > 0) p.invuln -= dt;

  // Skid marks + drift dust
  const back = CARS.radius * 0.78;
  const side = CARS.radius * (state.vehicle === "bike" ? 0.15 : 0.5);
  const rx = p.x - fx * back;
  const ry = p.y - fy * back;
  const lx = rx - fy * side;
  const ly = ry + fx * side;
  const rrx = rx + fy * side;
  const rry = ry - fx * side;
  const sliding = p.slip > 85 || (input.handbrake && speed > 120);
  if (sliding || (CARS.alwaysTrail && speed > 60)) {
    if (p.lastRear) {
      state.skids.push({ x1: p.lastRear.lx, y1: p.lastRear.ly, x2: lx, y2: ly, life: 5 });
      state.skids.push({ x1: p.lastRear.rx, y1: p.lastRear.ry, x2: rrx, y2: rry, life: 5 });
      if (state.skids.length > 700) state.skids.splice(0, state.skids.length - 700);
    }
    p.lastRear = { lx, ly, rx: rrx, ry: rry };
    if (sliding && state.rng() < 0.5) {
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
  const c = state.chaser;
  const vf = state.stats.maxSpeed / CAR.maxSpeed;
  const chasing = state.status === "playing";
  const farLimit = Math.max(state.view.w, state.view.h) * 1.6;

  for (const d of state.dinos) {
    d.age += dt;
    const dist = Math.hypot(p.x - d.x, p.y - d.y);
    if (chasing && dist > farLimit) {
      // Lost track of you — sneak back in from a corner (blockers reappear ahead of you).
      const pt = d.role === "block" ? spawnAheadPoint(state) : spawnPoint(state);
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
      const blocking = d.role === "block" && dist > BLOCKER.attackRange;
      const lead = blocking ? BLOCKER.lead : c.lead[d.kind === "trex" ? 1 : 0];
      const tx = p.x + p.vx * lead;
      const ty = p.y + p.vy * lead;
      const desired = Math.atan2(ty - d.y, tx - d.x);
      const maxTurn = s.dinoTurn * c.turnMul * d.turnMul * (d.kind === "trex" ? 0.8 : 1) * dt;
      d.angle += clamp(angleDiff(desired, d.angle), -maxTurn, maxTurn);
      let target = s.dinoSpeed * vf * c.speedMul * d.speedMul * (d.kind === "trex" ? 0.88 : 1);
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
      d.stepTimer = c.trail === "footprint" ? (d.kind === "trex" ? 0.24 : 0.16) : 0.05;
      d.stepSide *= -1;
      const off = d.kind === "trex" ? 11 : 7;
      if (c.trail === "smoke" || c.trail === "wake") {
        const bx = d.x - Math.cos(d.angle) * d.radius;
        const by = d.y - Math.sin(d.angle) * d.radius;
        addParticle(state, {
          kind: c.trail === "smoke" ? "smoke" : "dust",
          x: bx - Math.sin(d.angle) * off * d.stepSide * 0.6,
          y: by + Math.cos(d.angle) * off * d.stepSide * 0.6,
          vx: -d.vx * 0.1,
          vy: -d.vy * 0.1,
          life: c.trail === "smoke" ? 0.55 : 0.7,
          maxLife: c.trail === "smoke" ? 0.55 : 0.7,
          size: (d.kind === "trex" ? 7 : 4.5) * (c.trail === "smoke" ? 1 : 1.2),
        });
        continue;
      }
      if (c.trail !== "footprint") continue;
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

/** A ready shield eats one hit and shoves nearby chasers away. Returns true if it absorbed. */
export function absorbWithShield(state: GameState, damage: number): boolean {
  if (!state.shield || damage <= 0) return false;
  const p = state.player;
  state.shield = false;
  p.invuln = 1.1;
  for (const d of state.dinos) {
    const dx = d.x - p.x, dy = d.y - p.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist < PICKUPS.shieldPush) {
      d.vx = (dx / dist) * 420;
      d.vy = (dy / dist) * 420;
      d.stun = Math.max(d.stun, 0.9);
    }
  }
  state.shake = Math.max(state.shake, 8);
  state.texts.push({ text: "BLOCKED!", x: p.x, y: p.y - 30, life: 0.9, maxLife: 0.9, big: false });
  state.events.push({ type: "shieldBreak", x: p.x, y: p.y });
  return true;
}

function blast(state: GameState, x: number, y: number, n: number) {
  const { rng } = state;
  for (let i = 0; i < n; i++) {
    const ang = rng() * TAU;
    const sp = 60 + rng() * 240;
    addParticle(state, {
      kind: i % 3 === 0 ? "smoke" : i % 3 === 1 ? "fire" : "debris",
      x,
      y,
      vx: Math.cos(ang) * sp,
      vy: Math.sin(ang) * sp,
      life: 0.4 + rng() * 0.5,
      maxLife: 0.9,
      size: 5 + rng() * 9,
    });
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

function updateGun(state: GameState, dt: number, input: InputState) {
  const g = state.gun;
  if (g.cooldown > 0) g.cooldown -= dt;
  if (!input.fire || !g.has || g.cooldown > 0) return;
  if (g.ammo <= 0) {
    g.cooldown = 0.45;
    state.events.push({ type: "empty" });
    return;
  }
  g.ammo -= 1;
  g.cooldown = PICKUPS.fireCooldown;
  const p = state.player;
  // Soft auto-aim: lock onto the closest dino roughly in front of the car.
  let aim = p.angle;
  let best = Number.POSITIVE_INFINITY;
  for (const d of state.dinos) {
    const dist = Math.hypot(d.x - p.x, d.y - p.y);
    if (dist > PICKUPS.autoAimRange || dist >= best) continue;
    const ang = Math.atan2(d.y - p.y, d.x - p.x);
    if (Math.abs(angleDiff(ang, p.angle)) > PICKUPS.autoAimCone) continue;
    best = dist;
    aim = ang;
  }
  const cx = Math.cos(aim);
  const cy = Math.sin(aim);
  state.bullets.push({
    x: p.x + cx * 26,
    y: p.y + cy * 26,
    vx: cx * PICKUPS.bulletSpeed + p.vx * 0.4,
    vy: cy * PICKUPS.bulletSpeed + p.vy * 0.4,
    life: PICKUPS.bulletLife,
  });
  state.events.push({ type: "shoot" });
}

function updateBullets(state: GameState, dt: number) {
  if (!state.bullets.length) return;
  const dead = new Set<number>();
  const { rng } = state;
  for (const b of state.bullets) {
    b.life -= dt;
    // two half-steps so fast bullets don't skip over a dino
    for (let sub = 0; sub < 2 && b.life > 0; sub++) {
      b.x += b.vx * dt * 0.5;
      b.y += b.vy * dt * 0.5;
      for (const d of state.dinos) {
        if (dead.has(d.id)) continue;
        if (Math.hypot(d.x - b.x, d.y - b.y) > d.radius + 8) continue;
        b.life = 0;
        d.hp -= 1;
        d.stun = Math.max(d.stun, 0.5);
        d.vx += b.vx * 0.25;
        d.vy += b.vy * 0.25;
        const n = d.hp <= 0 ? 14 : 5;
        for (let i = 0; i < n; i++) {
          const ang = rng() * TAU;
          const sp = 80 + rng() * 220;
          addParticle(state, {
            kind: i % 2 ? "debris" : "fire",
            x: d.x,
            y: d.y,
            vx: Math.cos(ang) * sp,
            vy: Math.sin(ang) * sp,
            life: 0.4 + rng() * 0.4,
            maxLife: 0.8,
            size: 4 + rng() * 5,
          });
        }
        if (d.hp <= 0) {
          dead.add(d.id);
          state.texts.push({ text: "POW!", x: d.x, y: d.y - 20, life: 0.8, maxLife: 0.8, big: false });
          state.shake = Math.max(state.shake, 6);
          state.events.push({ type: "kill", x: d.x, y: d.y });
        }
        break;
      }
    }
  }
  state.bullets = state.bullets.filter((b) => b.life > 0);
  if (dead.size) state.dinos = state.dinos.filter((d) => !dead.has(d.id));
}

function updatePickups(state: GameState, dt: number) {
  const p = state.player;
  const g = state.gun;
  const farLimit = Math.max(state.view.w, state.view.h) * 1.6;
  const coinLimit = Math.max(state.view.w, state.view.h) * 0.9;
  const reach = state.stats.radius + PICKUPS.pickRadius;
  const keep: Pickup[] = [];
  state.magnet = Math.max(0, state.magnet - dt);
  state.nitro = Math.max(0, state.nitro - dt);
  for (const pk of state.pickups) {
    pk.age += dt;
    if (state.magnet > 0 && pk.kind === "coin") {
      const dx = p.x - pk.x, dy = p.y - pk.y;
      const d = Math.hypot(dx, dy);
      if (d < PICKUPS.magnetRange && d > 0) {
        const step = Math.min(d, (900 + Math.hypot(p.vx, p.vy)) * dt);
        pk.x += (dx / d) * step;
        pk.y += (dy / d) * step;
      }
    }
    const dist = Math.hypot(pk.x - p.x, pk.y - p.y);
    if (dist > (pk.kind === "coin" ? coinLimit : farLimit)) {
      if (pk.kind === "gun") state.gunTimer = 0.5;
      continue; // left behind — a fresh one will appear nearer
    }
    if (dist > reach) {
      keep.push(pk);
      continue;
    }
    if (pk.kind === "coin") {
      state.coins += 1;
      state.texts.push({ text: "+1", x: pk.x, y: pk.y - 16, life: 0.7, maxLife: 0.7, big: false });
      state.events.push({ type: "coin" });
    } else if (pk.kind === "magnet") {
      state.magnet = PICKUPS.magnetDuration;
      state.texts.push({ text: "MAGNET!", x: pk.x, y: pk.y - 20, life: 1.1, maxLife: 1.1, big: false });
      state.events.push({ type: "magnet" });
    } else if (pk.kind === "nitro") {
      state.nitro = PICKUPS.nitroDuration;
      state.texts.push({ text: "NITRO!", x: pk.x, y: pk.y - 20, life: 1.1, maxLife: 1.1, big: false });
      state.events.push({ type: "nitro" });
    } else if (pk.kind === "shield") {
      state.shield = true;
      state.texts.push({ text: "SHIELD!", x: pk.x, y: pk.y - 20, life: 1.1, maxLife: 1.1, big: false });
      state.events.push({ type: "shield" });
    } else if (pk.kind === "gun") {
      g.has = true;
      g.ammo = Math.min(PICKUPS.maxAmmo, g.ammo + PICKUPS.gunAmmo);
      state.texts.push({ text: "GUN!", x: pk.x, y: pk.y - 20, life: 1.1, maxLife: 1.1, big: false });
      state.events.push({ type: "gun" });
    } else {
      if (g.ammo >= PICKUPS.maxAmmo) {
        keep.push(pk); // full — leave it for later
        continue;
      }
      const amount = Math.min(PICKUPS.ammoPerBox, PICKUPS.maxAmmo - g.ammo);
      g.ammo += amount;
      state.texts.push({ text: `+${amount} AMMO`, x: pk.x, y: pk.y - 20, life: 1, maxLife: 1, big: false });
      state.events.push({ type: "ammo", amount });
    }
  }
  state.pickups = keep;

  const count = (k: PickupKind) => state.pickups.reduce((n, pk) => n + (pk.kind === k ? 1 : 0), 0);

  // Coins: every level, every difficulty.
  state.coinTimer -= dt;
  if (state.coinTimer <= 0 && count("coin") < PICKUPS.maxCoins) {
    spawnPickup(state, "coin");
    state.coinTimer = PICKUPS.coinEvery;
  }

  // Coin magnet: every level, one at a time.
  if (state.magnet <= 0 && count("magnet") === 0) {
    state.magnetTimer -= dt;
    if (state.magnetTimer <= 0) {
      spawnPickup(state, "magnet");
      state.magnetTimer = PICKUPS.magnetEvery;
    }
  }

  // Nitro and shield: every level, one at a time.
  if (state.nitro <= 0 && count("nitro") === 0) {
    state.nitroTimer -= dt;
    if (state.nitroTimer <= 0) {
      spawnPickup(state, "nitro");
      state.nitroTimer = PICKUPS.nitroEvery;
    }
  }
  if (!state.shield && count("shield") === 0) {
    state.shieldTimer -= dt;
    if (state.shieldTimer <= 0) {
      spawnPickup(state, "shield");
      state.shieldTimer = PICKUPS.shieldEvery;
    }
  }

  // Gun: every difficulty, one per level.
  if (state.settings.guns && !g.has && count("gun") === 0) {
    state.gunTimer -= dt;
    if (state.gunTimer <= 0) spawnPickup(state, "gun");
  }

  // Bullet boxes: only once you own the gun (bullets run out).
  if (g.has && g.ammo < PICKUPS.maxAmmo && count("ammo") < PICKUPS.maxAmmoBoxes) {
    state.ammoTimer -= dt * (g.ammo === 0 ? 2.5 : 1);
    if (state.ammoTimer <= 0) {
      spawnPickup(state, "ammo");
      state.ammoTimer = PICKUPS.ammoEvery;
    }
  }
}

function handleCollisions(state: GameState) {
  const dead = new Set<number>();
  const ds = state.dinos;
  for (let i = 0; i < ds.length; i++) {
    const a = ds[i]!;
    if (dead.has(a.id) || a.age < 0.4) continue;
    for (let j = i + 1; j < ds.length; j++) {
      const b = ds[j]!;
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
  const c = state.chaser;
  const blown = new Set<number>();
  for (const d of state.dinos) {
    const dx = p.x - d.x;
    const dy = p.y - d.y;
    const dist = Math.hypot(dx, dy) || 1;
    const minD = d.radius + state.stats.radius;
    if (dist >= minD) continue;
    const nx = dx / dist;
    const ny = dy / dist;
    const damage = state.invincible
      ? 0
      : Math.round(c.damage[d.kind === "trex" ? 1 : 0] * state.settings.damageMul * state.stats.armor);
    if (c.explodes) {
      // Missiles and drones blow up on impact (no clash point, but they're gone).
      blown.add(d.id);
      blast(state, d.x, d.y, 16);
      state.texts.push({ text: "BOOM!", x: d.x, y: d.y - 20, life: 0.8, maxLife: 0.8, big: false });
      state.shake = Math.max(state.shake, 12);
      p.vx += nx * 200;
      p.vy += ny * 200;
      if (p.invuln > 0) continue;
      if (absorbWithShield(state, damage)) continue;
      p.health = Math.max(0, p.health - damage);
      p.invuln = 1.1;
      if (damage > 0) {
        state.texts.push({ text: `-${damage}`, x: p.x, y: p.y - 30, life: 0.8, maxLife: 0.8, big: false });
      }
      state.events.push({ type: "hit", x: p.x, y: p.y, damage });
      continue;
    }
    // separate
    const push = minD - dist;
    p.x += nx * push * 0.6;
    p.y += ny * push * 0.6;
    d.x -= nx * push * 0.4;
    d.y -= ny * push * 0.4;
    if (p.invuln > 0 || d.stun > 0) continue;
    if (absorbWithShield(state, damage)) continue;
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
  if (blown.size) state.dinos = state.dinos.filter((d) => !blown.has(d.id));
}

function updateEffects(state: GameState, dt: number) {
  for (const s of state.skids) s.life -= dt;
  if ((state.skids[0]?.life ?? 1) <= 0) {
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
    updateGun(state, dt, input);
  } else {
    updatePlayer(state, dt, { ...NO_INPUT, throttle: -1 });
  }
  updateDinos(state, dt);
  updateBullets(state, dt);

  if (state.status === "playing") {
    handleCollisions(state);
    updatePickups(state, dt);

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
