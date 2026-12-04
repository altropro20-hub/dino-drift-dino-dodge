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
  /** Share of hunters that cut you off from the front instead of chasing from behind. */
  blockerShare: number;
}

export const DIFFICULTIES: Record<Difficulty, DifficultyConfig> = {
  easy: {
    label: "Easy",
    blurb: "Slow, clumsy hunters",
    dinoSpeed: 245,
    dinoTurn: 1.9,
    spawnEvery: 3.4,
    damageMul: 0.6,
    maxDinosBase: 3,
    guns: true,
    blockerShare: 0,
  },
  normal: {
    label: "Normal",
    blurb: "A fair hunt",
    dinoSpeed: 295,
    dinoTurn: 2.3,
    spawnEvery: 2.7,
    damageMul: 1,
    maxDinosBase: 4,
    guns: true,
    blockerShare: 0,
  },
  hard: {
    label: "Hard",
    blurb: "Fast pack · Ambushes",
    dinoSpeed: 340,
    dinoTurn: 2.75,
    spawnEvery: 2.1,
    damageMul: 1.4,
    maxDinosBase: 5,
    guns: true,
    blockerShare: 0.45,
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
  /** Chance a new hunter is a blocker that heads you off from the front. */
  blockerShare: number;
}

export const MAX_HEALTH = 100;
export const MAX_LEVEL = 99;

export type VehicleId = "car" | "bike" | "truck" | "tank" | "boat" | "jet";
export type ChaserId = "dino" | "bull" | "yeti" | "drone" | "shark" | "missile";
export type ThemeId =
  | "jungle"
  | "desert"
  | "snow"
  | "mud"
  | "ocean"
  | "sky"
  | "moon"
  | "dragon"
  | "candy"
  | "neon"
  | "crystal"
  | "enchanted"
  | "ruins"
  | "mushroom";

export const VEHICLE_ORDER: VehicleId[] = ["car", "bike", "truck", "tank", "boat", "jet"];
export const THEME_ORDER: ThemeId[] = [
  "jungle",
  "desert",
  "snow",
  "mud",
  "ocean",
  "sky",
  "moon",
  "dragon",
  "candy",
  "neon",
  "crystal",
  "enchanted",
  "ruins",
  "mushroom",
];

export interface MapConfig {
  name: string;
  blurb: string;
  /** Coin price for standalone maps; vehicle worlds unlock with their vehicle. */
  price: number;
}

export const MAPS: Record<ThemeId, MapConfig> = {
  jungle: { name: "Jungle", blurb: "The original dinosaur hunting ground", price: 0 },
  desert: { name: "Desert", blurb: "Sun-baked sand and cacti", price: 0 },
  snow: { name: "Snow", blurb: "A frozen wilderness", price: 0 },
  mud: { name: "Battlefield", blurb: "Mud, steel and smoke", price: 0 },
  ocean: { name: "Ocean", blurb: "Open water and coral", price: 0 },
  sky: { name: "Sky", blurb: "A world above the clouds", price: 0 },
  moon: { name: "Moon Base", blurb: "Craters and moon rocks in deep space", price: 90 },
  dragon: { name: "Dragon Realm", blurb: "Volcanic ash and glowing lava", price: 140 },
  candy: { name: "Candyland", blurb: "Lollipops and pastel candy hills", price: 180 },
  neon: { name: "Neon Grid", blurb: "Electric lights in a digital city", price: 240 },
  crystal: { name: "Crystal Cavern", blurb: "Turquoise crystals and shimmering stone", price: 280 },
  enchanted: {
    name: "Enchanted Forest",
    blurb: "Ancient trees and glowing fairy rings",
    price: 320,
  },
  ruins: { name: "Lost Ruins", blurb: "Broken columns and forgotten temples", price: 360 },
  mushroom: { name: "Mushroom Kingdom", blurb: "Giant red mushrooms and spotted caps", price: 400 },
};

/** Extra standalone worlds sold in the Shop. */
export const SHOP_MAP_ORDER = [
  "moon",
  "dragon",
  "candy",
  "neon",
  "crystal",
  "enchanted",
  "ruins",
  "mushroom",
] as const;

export interface VehicleStats {
  maxSpeed: number;
  accel: number;
  brake: number;
  turnRate: number;
  handbrakeTurnRate: number;
  /** Lateral grip: lower = more slippery. */
  grip: number;
  handbrakeGrip: number;
  radius: number;
  /** Slowest forward speed (negative = how fast it reverses; jets can't stop). */
  minSpeed: number;
  /** Multiplier on damage taken: lower = tougher. */
  armor: number;
  /** Leaves a trail all the time (tank tracks, boat wake, jet contrail), not just when sliding. */
  alwaysTrail: boolean;
}

export interface VehicleConfig {
  name: string;
  blurb: string;
  /** Coins needed to buy it in the Shop. 0 = owned from the start. */
  price: number;
  theme: ThemeId;
  chaser: ChaserId;
  stats: VehicleStats;
}

export interface ChaserConfig {
  /** Plural, lowercase: "dinos". */
  name: string;
  smallName: string;
  bigName: string;
  speedMul: number;
  turnMul: number;
  /** [small, big] */
  radius: [number, number];
  damage: [number, number];
  /** How far ahead (seconds) it aims at where you're going. [small, big] */
  lead: [number, number];
  /** Blows up when it hits you (missiles, drones) instead of biting and bouncing off. */
  explodes: boolean;
  trail: "footprint" | "smoke" | "wake" | "none";
  /** Shown when you lose. */
  loseWord: string;
}

export const VEHICLES: Record<VehicleId, VehicleConfig> = {
  car: {
    name: "Blue Car",
    blurb: "Slippery all-rounder",
    price: 0,
    theme: "jungle",
    chaser: "dino",
    stats: {
      maxSpeed: 440,
      accel: 720,
      brake: 900,
      turnRate: 3.4,
      handbrakeTurnRate: 4.8,
      grip: 2.6,
      handbrakeGrip: 0.7,
      radius: 18,
      minSpeed: -120,
      armor: 1,
      alwaysTrail: false,
    },
  },
  bike: {
    name: "Motorbike",
    blurb: "Super quick, but fragile",
    price: 60,
    theme: "desert",
    chaser: "bull",
    stats: {
      maxSpeed: 520,
      accel: 860,
      brake: 950,
      turnRate: 3.9,
      handbrakeTurnRate: 5.4,
      grip: 2.0,
      handbrakeGrip: 0.5,
      radius: 13,
      minSpeed: -80,
      armor: 1.25,
      alwaysTrail: false,
    },
  },
  truck: {
    name: "Monster Truck",
    blurb: "Big wheels, tough body",
    price: 120,
    theme: "snow",
    chaser: "yeti",
    stats: {
      maxSpeed: 410,
      accel: 640,
      brake: 850,
      turnRate: 3.0,
      handbrakeTurnRate: 4.4,
      grip: 3.0,
      handbrakeGrip: 0.9,
      radius: 23,
      minSpeed: -120,
      armor: 0.75,
      alwaysTrail: false,
    },
  },
  tank: {
    name: "Tank",
    blurb: "Slow but armored",
    price: 195,
    theme: "mud",
    chaser: "drone",
    stats: {
      maxSpeed: 330,
      accel: 520,
      brake: 1000,
      turnRate: 2.9,
      handbrakeTurnRate: 4.3,
      grip: 3.6,
      handbrakeGrip: 1.1,
      radius: 24,
      minSpeed: -150,
      armor: 0.5,
      alwaysTrail: true,
    },
  },
  boat: {
    name: "Speedboat",
    blurb: "Glides like it's on ice",
    price: 285,
    theme: "ocean",
    chaser: "shark",
    stats: {
      maxSpeed: 480,
      accel: 700,
      brake: 600,
      turnRate: 3.2,
      handbrakeTurnRate: 4.6,
      grip: 1.3,
      handbrakeGrip: 0.45,
      radius: 19,
      minSpeed: -80,
      armor: 0.9,
      alwaysTrail: true,
    },
  },
  jet: {
    name: "Jet",
    blurb: "Fastest · can't stop",
    price: 390,
    theme: "sky",
    chaser: "missile",
    stats: {
      maxSpeed: 600,
      accel: 820,
      brake: 500,
      turnRate: 3.0,
      handbrakeTurnRate: 4.2,
      grip: 2.2,
      handbrakeGrip: 0.8,
      radius: 20,
      minSpeed: 240,
      armor: 1,
      alwaysTrail: true,
    },
  },
};

export const CHASERS: Record<ChaserId, ChaserConfig> = {
  dino: {
    name: "dinos",
    smallName: "Raptor",
    bigName: "T-rex",
    speedMul: 1,
    turnMul: 1,
    radius: [20, 30],
    damage: [16, 28],
    lead: [0.35, 0.15],
    explodes: false,
    trail: "footprint",
    loseWord: "EATEN!",
  },
  bull: {
    name: "bulls",
    smallName: "Bull",
    bigName: "Buffalo",
    speedMul: 1.05,
    turnMul: 0.82,
    radius: [20, 28],
    damage: [18, 30],
    lead: [0.3, 0.15],
    explodes: false,
    trail: "footprint",
    loseWord: "TRAMPLED!",
  },
  yeti: {
    name: "yetis",
    smallName: "Yeti",
    bigName: "Big Yeti",
    speedMul: 0.95,
    turnMul: 1.05,
    radius: [20, 30],
    damage: [16, 28],
    lead: [0.35, 0.15],
    explodes: false,
    trail: "footprint",
    loseWord: "CAUGHT!",
  },
  drone: {
    name: "drones",
    smallName: "Drone",
    bigName: "Bomber",
    speedMul: 1,
    turnMul: 1.25,
    radius: [16, 24],
    damage: [14, 24],
    lead: [0.4, 0.2],
    explodes: true,
    trail: "none",
    loseWord: "DESTROYED!",
  },
  shark: {
    name: "sharks",
    smallName: "Shark",
    bigName: "Great White",
    speedMul: 1,
    turnMul: 1,
    radius: [20, 32],
    damage: [18, 30],
    lead: [0.3, 0.15],
    explodes: false,
    trail: "wake",
    loseWord: "CHOMPED!",
  },
  missile: {
    name: "missiles",
    smallName: "Missile",
    bigName: "Rocket",
    speedMul: 1.12,
    turnMul: 0.72,
    radius: [13, 20],
    damage: [18, 30],
    lead: [0.2, 0.1],
    explodes: true,
    trail: "smoke",
    loseWord: "SHOT DOWN!",
  },
};

/** The starter car's stats (chaser speeds scale with how fast your vehicle is compared to this). */
export const CAR = VEHICLES.car.stats;

/** Coins, coin magnet, the gun and bullet boxes (every difficulty). */
export const PICKUPS = {
  /** Extra reach around the car for grabbing a pickup. */
  pickRadius: 26,
  /** Coins kept scattered around the car at once. */
  maxCoins: 7,
  coinEvery: 0.7,
  /** Seconds into a level before the gun shows up. */
  gunDelay: 3,
  /** Bullets loaded in the gun when you pick it up. */
  gunAmmo: 12,
  /** Bullets in one bullet box. */
  ammoPerBox: 8,
  maxAmmo: 30,
  maxAmmoBoxes: 2,
  /** Coin magnet: seconds it lasts, pull range, and how often one appears. */
  magnetDuration: 4,
  magnetRange: 520,
  magnetEvery: 14,
  /** Nitro: seconds it lasts, speed multiplier, how often one appears. */
  nitroDuration: 3.5,
  nitroBoost: 1.6,
  nitroEvery: 12,
  /** Shield: blocks one hit; shove range when it pops; how often one appears. */
  shieldPush: 220,
  shieldEvery: 18,
  ammoEvery: 4.5,
  fireCooldown: 0.24,
  bulletSpeed: 950,
  bulletLife: 0.8,
  autoAimRange: 650,
  autoAimCone: 1.1,
};

/** Hard-mode blockers: how far ahead (seconds) they aim, and when they switch to a direct attack. */
export const BLOCKER = {
  lead: 1.25,
  attackRange: 240,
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
    blockerShare: d.blockerShare,
  };
}
