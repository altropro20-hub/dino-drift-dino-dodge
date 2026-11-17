import type { ChaserId, ThemeId, VehicleId } from "./config";

// Canvas drawing colors. The HTML UI uses the design tokens in styles.css; the canvas
// cannot read Tailwind classes, so its colors live here in one place.
export const PALETTE = {
  ground: "#2fae6c",
  patch: "#29a364",
  patchDeep: "#25975c",
  leafLight: "#46c98c",
  leafMid: "#38b97b",
  leafDark: "#23905a",
  rock: "#25935c",
  rockLight: "#2ea66a",
  grass: "#27a062",
  dino: "#1d6c45",
  dinoDark: "#155637",
  dinoBack: "#247a50",
  dinoEye: "#f6d64a",
  carBody: "#3d9fe9",
  carBodyDark: "#2278c2",
  carHighlight: "#7cc4f5",
  carRoof: "#f4f8fb",
  carGlass: "#24405a",
  wheel: "#1b2a33",
  headlight: "#fff6c8",
  taillight: "#ff4d4d",
  skid: "#17603d",
  shadow: "rgba(8, 48, 28, 0.28)",
  footprint: "#1d7a4b",
  crater: "#1b6a42",
  bone: "#eef3df",
  fire: ["#fff3a6", "#ffc23d", "#ff7a2e"] as const,
  smoke: "#3d5c4a",
  dust: "#bfeed3",
  text: "#fff7cc",
  textInk: "#174f33",
  indicator: "#ff5a3c",
  coin: "#ffd23f",
  coinDark: "#d99a12",
  coinShine: "#fff6c2",
  pickupGlow: "rgba(255, 236, 140, 0.35)",
  gunMetal: "#2b3540",
  gunMetalLight: "#55636f",
  gunGrip: "#7a4a24",
  ammoBox: "#8a5a2b",
  ammoBoxDark: "#5e3b19",
  bullet: "#ffe066",
  bulletCasing: "#e0a526",
  bulletTrail: "rgba(255, 240, 160, 0.5)",
  magnetRed: "#e23b3b",
  magnetTip: "#d8dde2",
  nitroBody: "#2f7de1",
  nitroCap: "#e8eef5",
  nitroFlame: "#ff8a1f",
  shieldCyan: "#4fe3ff",
  pickupIndicator: "#ffd23f",
  joystick: "rgba(255,255,255,0.22)",
  joystickKnob: "rgba(255,255,255,0.55)",
  beam: "rgba(255,255,240,0.35)",
  beamEnd: "rgba(255,255,240,0)",
  rotorBlur: "rgba(220, 230, 238, 0.4)",
  ripple: "rgba(255, 255, 255, 0.22)",
  iconShadow: "rgba(0, 0, 0, 0.22)",
};

/** Map look for each vehicle's world. */
export interface ThemeColors {
  ground: string;
  patch: string;
  patchDeep: string;
  leafLight: string;
  leafMid: string;
  leafDark: string;
  rock: string;
  rockLight: string;
  grass: string;
  skid: string;
  footprint: string;
  /** null = no scorch mark left behind (water, sky). */
  crater: string | null;
  dust: string;
  shadow: string;
  /** Draw clouds instead of plants and rocks. */
  clouds: boolean;
}

export const THEMES: Record<ThemeId, ThemeColors> = {
  jungle: {
    ground: PALETTE.ground,
    patch: PALETTE.patch,
    patchDeep: PALETTE.patchDeep,
    leafLight: PALETTE.leafLight,
    leafMid: PALETTE.leafMid,
    leafDark: PALETTE.leafDark,
    rock: PALETTE.rock,
    rockLight: PALETTE.rockLight,
    grass: PALETTE.grass,
    skid: PALETTE.skid,
    footprint: PALETTE.footprint,
    crater: PALETTE.crater,
    dust: PALETTE.dust,
    shadow: PALETTE.shadow,
    clouds: false,
  },
  desert: {
    ground: "#e8c27a",
    patch: "#ddb36a",
    patchDeep: "#d3a85f",
    leafLight: "#a6c46e",
    leafMid: "#86ad59",
    leafDark: "#628d44",
    rock: "#c4945a",
    rockLight: "#d6a96b",
    grass: "#c39a52",
    skid: "#b4874a",
    footprint: "#c08f52",
    crater: "#9f7038",
    dust: "#fff1cf",
    shadow: "rgba(110, 66, 12, 0.25)",
    clouds: false,
  },
  snow: {
    ground: "#e6f0f6",
    patch: "#d8e7f1",
    patchDeep: "#c9deec",
    leafLight: "#4f9a7a",
    leafMid: "#3d8466",
    leafDark: "#2b6a50",
    rock: "#b2c3d0",
    rockLight: "#c8d6e0",
    grass: "#bccfdd",
    skid: "#a9bfd1",
    footprint: "#b6cadb",
    crater: "#8297a8",
    dust: "#ffffff",
    shadow: "rgba(40, 70, 105, 0.2)",
    clouds: false,
  },
  mud: {
    ground: "#8b904f",
    patch: "#808547",
    patchDeep: "#747940",
    leafLight: "#73a048",
    leafMid: "#5e8a3c",
    leafDark: "#4a6e2f",
    rock: "#6d6d54",
    rockLight: "#848469",
    grass: "#6c793b",
    skid: "#5b5e33",
    footprint: "#686c39",
    crater: "#4c4f2e",
    dust: "#d9d5a9",
    shadow: "rgba(30, 30, 10, 0.3)",
    clouds: false,
  },
  ocean: {
    ground: "#2f8fd6",
    patch: "#2b85ca",
    patchDeep: "#2679bb",
    leafLight: "#ffa48f",
    leafMid: "#ff8577",
    leafDark: "#e2635e",
    rock: "#e6d29a",
    rockLight: "#f2e2b2",
    grass: "#8fd0ff",
    skid: "#d6f0ff",
    footprint: "#bfe6ff",
    crater: null,
    dust: "#e8f7ff",
    shadow: "rgba(10, 40, 85, 0.28)",
    clouds: false,
  },
  sky: {
    ground: "#7cc4f0",
    patch: "#86caf2",
    patchDeep: "#90d0f4",
    leafLight: "#ffffff",
    leafMid: "#f2f8fd",
    leafDark: "#dcebf6",
    rock: "#ffffff",
    rockLight: "#ffffff",
    grass: "#ffffff",
    skid: "#ffffff",
    footprint: "#ffffff",
    crater: null,
    dust: "#ffffff",
    shadow: "rgba(20, 60, 105, 0.22)",
    clouds: true,
  },
};

/** Body colors for each vehicle: [main, dark, highlight]. */
export const VEHICLE_COLORS: Record<VehicleId, { body: string; dark: string; light: string }> = {
  car: { body: PALETTE.carBody, dark: PALETTE.carBodyDark, light: PALETTE.carHighlight },
  bike: { body: "#e8473b", dark: "#a92a22", light: "#ff8a7a" },
  truck: { body: "#ff8a1f", dark: "#c45d06", light: "#ffbf73" },
  tank: { body: "#6b7d3a", dark: "#4b5a26", light: "#8fa252" },
  boat: { body: "#f6fbff", dark: "#c9d9e6", light: "#3d9fe9" },
  jet: { body: "#9fb2c2", dark: "#6b8193", light: "#d4e0ea" },
};

/** Colors for each kind of chaser: [main, dark, accent, eye]. Debris uses `main`. */
export const CHASER_COLORS: Record<ChaserId, { main: string; dark: string; accent: string; eye: string }> = {
  dino: { main: PALETTE.dino, dark: PALETTE.dinoDark, accent: PALETTE.dinoBack, eye: PALETTE.dinoEye },
  bull: { main: "#7a4524", dark: "#4f2a13", accent: "#f2e6cf", eye: "#ff3b2f" },
  yeti: { main: "#f4f8fb", dark: "#c8d6e2", accent: "#6fa7d6", eye: "#1b2a33" },
  drone: { main: "#3a4450", dark: "#232a32", accent: "#9aa7b3", eye: "#ff3b2f" },
  shark: { main: "#6f8aa0", dark: "#4d667b", accent: "#a7bccb", eye: "#1b2a33" },
  missile: { main: "#eef2f5", dark: "#b8c3cc", accent: "#e8392f", eye: "#ffc23d" },
};

/** Multiplayer race track colors. */
export const RACE_COLORS = {
  grass: "#2f9e5f",
  grassDot: "#278a52",
  kerb: "#f4f1ea",
  kerbRed: "#e0483e",
  road: "#4a4f5a",
  roadLine: "rgba(255,255,255,0.35)",
  startA: "#ffffff",
  startB: "#1b1e24",
  cone: "#ff8a1f",
  coneStripe: "#ffffff",
  rock: "#8a8f99",
  rockLight: "#a9aeb8",
  barrel: "#d23b3b",
  barrelTop: "#f2c94c",
  shadow: "rgba(0,0,0,0.25)",
  nameTag: "rgba(15,20,35,0.75)",
  nameText: "#ffffff",
} as const;
