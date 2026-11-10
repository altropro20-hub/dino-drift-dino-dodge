export type Difficulty = "easy" | "normal" | "hard";

export const DIFFICULTY_ORDER: Difficulty[] = ["easy", "normal", "hard"];

export interface DifficultyConfig {
  label: string;
  blurb: string;
  /** Base cruising speed of a raptor in world units / second. */
  dinoSpeed: number;
  /** How fast dinos can turn, radians / second. */
  dinoTurn: number;
  /** Seconds between new dinos sneaking in from the corners. */
  spawnEvery: number;
  /** Multiplier on bite damage. */
  damageMul: number;
  /** How many dinos can hunt at once on level 1. */
  maxDinosBase: number;
  /** Whether a gun (and bullet boxes) can be found on the map. */
  guns: boolean;
}

export const DIFFICULTIES: Record<Difficulty, DifficultyConfig> = {
  easy: {
    label: "Easy",
    blurb: "Slow, clumsy dinos",
    dinoSpeed: 245,
    dinoTurn: 1.9,
    spawnEvery: 3.4,
    damageMul: 0.6,
    maxDinosBase: 3,
    guns: false,
  },
  normal: {
    label: "Normal",
    blurb: "A fair hunt",
    dinoSpeed: 295,
    dinoTurn: 2.3,
    spawnEvery: 2.7,
    damageMul: 1,
    maxDinosBase: 4,
    guns: false,
  },
  hard: {
    label: "Hard",
    blurb: "Fast pack · find guns",
    dinoSpeed: 340,
    dinoTurn: 2.75,
    spawnEvery: 2.1,
    damageMul: 1.4,
    maxDinosBase: 5,
    guns: true,
  },
};

export interface LevelSettings {
  /** Dino clashes needed to clear the level. */
  target: number;
  dinoSpeed: number;
  dinoTurn: number;
  spawnEvery: number;
  maxDinos: number;
  damageMul: number;
  /** Chance a new dino is a big T-rex instead of a raptor. */
  trexChance: number;
  /** Gun + bullet pickups appear on this level. */
  guns: boolean;
}

export const MAX_HEALTH = 100;
export const MAX_LEVEL = 99;

export const CAR = {
  maxSpeed: 440,
  accel: 720,
  brake: 900,
  turnRate: 3.4,
  handbrakeTurnRate: 4.8,
  /** Lateral grip: lower = more slippery. */
  grip: 2.6,
  handbrakeGrip: 0.7,
  radius: 18,
};

/** Coins (every level), the gun and bullet boxes (Hard only). */
export const PICKUPS = {
  /** Extra reach around the car for grabbing a pickup. */
  pickRadius: 26,
  /** Coins kept scattered around the car at once. */
  maxCoins: 7,
  coinEvery: 0.7,
  /** Seconds into a Hard level before the gun shows up. */
  gunDelay: 3,
  /** Bullets loaded in the gun when you pick it up. */
  gunAmmo: 12,
  /** Bullets in one bullet box. */
  ammoPerBox: 8,
  maxAmmo: 30,
  maxAmmoBoxes: 2,
  ammoEvery: 4.5,
  fireCooldown: 0.24,
  bulletSpeed: 950,
  bulletLife: 0.8,
  autoAimRange: 650,
  autoAimCone: 1.1,
};

export function getLevelSettings(difficulty: Difficulty, level: number): LevelSettings {
  const d = DIFFICULTIES[difficulty];
  const l = Math.max(1, Math.min(MAX_LEVEL, Math.floor(level)));
  const steps = Math.min(l - 1, 20);
  return {
    target: Math.min(3 + (l - 1), 15),
    dinoSpeed: d.dinoSpeed * (1 + steps * 0.025),
    dinoTurn: d.dinoTurn * (1 + steps * 0.015),
    spawnEvery: Math.max(0.8, d.spawnEvery * (1 - steps * 0.03)),
    maxDinos: Math.min(12, d.maxDinosBase + Math.floor((l - 1) / 2)),
    damageMul: d.damageMul,
    trexChance: l >= 3 ? Math.min(0.4, (l - 2) * 0.06) : 0,
    guns: d.guns,
  };
}
