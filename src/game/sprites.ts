// Top-down drawings for every vehicle and chaser. Everything is drawn at the
// origin facing +x; callers translate/rotate first.
import type { ChaserId, VehicleId } from "./config";
import type { DinoKind } from "./engine";
import { CHASER_COLORS, PALETTE, VEHICLE_COLORS } from "./palette";

const TAU = Math.PI * 2;

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function ellipse(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, TAU);
  ctx.fill();
}

function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

export interface VehicleLook {
  angle: number;
  braking: boolean;
  hasGun: boolean;
  time: number;
  speed: number;
  shadow: string;
  /** Headlight beam in front (off for icons). */
  beam: boolean;
}

function headlightBeam(ctx: CanvasRenderingContext2D, from: number) {
  const grad = ctx.createLinearGradient(from, 0, from + 106, 0);
  grad.addColorStop(0, PALETTE.beam);
  grad.addColorStop(1, PALETTE.beamEnd);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(from - 2, -8);
  ctx.lineTo(from + 106, -42);
  ctx.lineTo(from + 106, 42);
  ctx.lineTo(from - 2, 8);
  ctx.closePath();
  ctx.fill();
}

function tailLights(ctx: CanvasRenderingContext2D, x: number, ys: number[], on: boolean) {
  const a = ctx.globalAlpha;
  ctx.fillStyle = PALETTE.taillight;
  ctx.globalAlpha = a * (on ? 1 : 0.55);
  for (const y of ys) {
    rr(ctx, x, y, 3, 5, 1.2);
    ctx.fill();
  }
  ctx.globalAlpha = a;
}

function roofGun(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = PALETTE.gunMetal;
  circle(ctx, -3, 0, 5.5);
  rr(ctx, -2, -2, 24, 4, 1.5);
  ctx.fill();
  ctx.fillStyle = PALETTE.gunMetalLight;
  rr(ctx, 2, -1, 16, 1.5, 0.75);
  ctx.fill();
}

function drawCarBody(ctx: CanvasRenderingContext2D, v: VehicleLook) {
  const c = VEHICLE_COLORS.car;
  ctx.fillStyle = v.shadow;
  rr(ctx, -22, -10, 48, 26, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.wheel;
  for (const [wx, wy] of [
    [12, -13],
    [12, 13],
    [-13, -13],
    [-13, 13],
  ] as const) {
    rr(ctx, wx - 5, wy - 3, 10, 6, 2);
    ctx.fill();
  }
  ctx.fillStyle = c.dark;
  rr(ctx, -24, -12.5, 48, 25, 8);
  ctx.fill();
  ctx.fillStyle = c.body;
  rr(ctx, -23, -11.5, 46, 21.5, 7);
  ctx.fill();
  ctx.fillStyle = c.light;
  rr(ctx, 8, -8, 12, 3, 1.5);
  ctx.fill();
  ctx.fillStyle = PALETTE.carGlass;
  rr(ctx, -13, -9.5, 24, 19, 4);
  ctx.fill();
  ctx.fillStyle = PALETTE.carRoof;
  rr(ctx, -10, -8.5, 15, 17, 3);
  ctx.fill();
  ctx.fillStyle = PALETTE.headlight;
  rr(ctx, 20, -10, 3.5, 5, 1.5);
  ctx.fill();
  rr(ctx, 20, 5, 3.5, 5, 1.5);
  ctx.fill();
  tailLights(ctx, -24, [-10, 5], v.braking);
}

function drawBikeBody(ctx: CanvasRenderingContext2D, v: VehicleLook) {
  const c = VEHICLE_COLORS.bike;
  ctx.fillStyle = v.shadow;
  ellipse(ctx, 0, 4, 24, 9);
  ctx.fillStyle = PALETTE.wheel;
  rr(ctx, 10, -3, 13, 6, 3);
  ctx.fill();
  rr(ctx, -23, -3.5, 13, 7, 3);
  ctx.fill();
  ctx.fillStyle = c.dark;
  rr(ctx, -15, -5.5, 29, 11, 5);
  ctx.fill();
  ctx.fillStyle = c.body;
  ellipse(ctx, 5, 0, 9, 6);
  ctx.fillStyle = c.light;
  ellipse(ctx, 7, -2.2, 4, 1.6);
  ctx.fillStyle = PALETTE.wheel;
  rr(ctx, -13, -4, 10, 8, 3);
  ctx.fill();
  ctx.lineCap = "round";
  ctx.strokeStyle = PALETTE.gunMetalLight;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(13, -10);
  ctx.lineTo(13, 10);
  ctx.stroke();
  ctx.strokeStyle = c.dark;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(-4, -5);
  ctx.lineTo(12, -9);
  ctx.moveTo(-4, 5);
  ctx.lineTo(12, 9);
  ctx.stroke();
  ctx.fillStyle = PALETTE.carRoof;
  circle(ctx, -5, 0, 6.5);
  ctx.fillStyle = c.body;
  rr(ctx, -11.5, -1.8, 12, 3.6, 1.8);
  ctx.fill();
  ctx.fillStyle = PALETTE.carGlass;
  ctx.beginPath();
  ctx.arc(-4, 0, 6, -1.0, 1.0);
  ctx.lineTo(-1, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.headlight;
  rr(ctx, 21, -2.5, 3, 5, 1.5);
  ctx.fill();
  tailLights(ctx, -24, [-2.5], v.braking);
}

function drawTruckBody(ctx: CanvasRenderingContext2D, v: VehicleLook) {
  const c = VEHICLE_COLORS.truck;
  ctx.fillStyle = v.shadow;
  rr(ctx, -30, -18, 64, 42, 10);
  ctx.fill();
  const roll = (v.time * v.speed * 0.05) % 4;
  for (const [wx, wy] of [
    [16, -17],
    [16, 17],
    [-17, -17],
    [-17, 17],
  ] as const) {
    ctx.fillStyle = PALETTE.wheel;
    rr(ctx, wx - 10, wy - 6.5, 20, 13, 4);
    ctx.fill();
    ctx.strokeStyle = PALETTE.gunMetalLight;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let k = -8 + roll; k < 9; k += 4) {
      ctx.moveTo(wx + k, wy - 5.5);
      ctx.lineTo(wx + k, wy + 5.5);
    }
    ctx.stroke();
  }
  ctx.fillStyle = c.dark;
  rr(ctx, -27, -13, 54, 26, 7);
  ctx.fill();
  ctx.fillStyle = c.body;
  rr(ctx, -26, -12, 52, 23, 6);
  ctx.fill();
  ctx.fillStyle = c.light;
  rr(ctx, 12, -9, 10, 3, 1.5);
  ctx.fill();
  ctx.strokeStyle = c.dark;
  ctx.lineWidth = 2;
  rr(ctx, -23, -9, 16, 18, 3);
  ctx.stroke();
  ctx.fillStyle = PALETTE.carGlass;
  rr(ctx, -4, -10, 15, 20, 4);
  ctx.fill();
  ctx.fillStyle = PALETTE.carRoof;
  rr(ctx, -2, -8.5, 9, 17, 3);
  ctx.fill();
  ctx.fillStyle = PALETTE.headlight;
  rr(ctx, 8, -8, 2, 16, 1);
  ctx.fill();
  rr(ctx, 24, -11, 3.5, 5, 1.5);
  ctx.fill();
  rr(ctx, 24, 6, 3.5, 5, 1.5);
  ctx.fill();
  tailLights(ctx, -27, [-11, 6], v.braking);
}

function drawTankBody(ctx: CanvasRenderingContext2D, v: VehicleLook) {
  const c = VEHICLE_COLORS.tank;
  ctx.fillStyle = v.shadow;
  rr(ctx, -30, -21, 64, 48, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.wheel;
  rr(ctx, -29, -23, 58, 11, 4);
  ctx.fill();
  rr(ctx, -29, 12, 58, 11, 4);
  ctx.fill();
  const off = (v.time * v.speed * 0.06) % 6;
  ctx.strokeStyle = PALETTE.gunMetalLight;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = -26 + (6 - off); x < 27; x += 6) {
    ctx.moveTo(x, -22);
    ctx.lineTo(x, -13);
    ctx.moveTo(x, 13);
    ctx.lineTo(x, 22);
  }
  ctx.stroke();
  ctx.fillStyle = c.dark;
  rr(ctx, -25, -14, 50, 28, 5);
  ctx.fill();
  ctx.fillStyle = c.body;
  rr(ctx, -24, -13, 48, 25, 4);
  ctx.fill();
  ctx.fillStyle = c.light;
  rr(ctx, -20, -11, 40, 3, 1.5);
  ctx.fill();
  ctx.fillStyle = c.dark;
  rr(ctx, 4, -3.2, 32, 6.4, 2);
  ctx.fill();
  rr(ctx, 32, -4.5, 7, 9, 2);
  ctx.fill();
  circle(ctx, -3, 0, 12);
  ctx.fillStyle = c.body;
  circle(ctx, -3, 0, 10.5);
  ctx.fillStyle = c.light;
  circle(ctx, -6, -3, 3.5);
  if (v.hasGun) {
    ctx.fillStyle = PALETTE.gunMetal;
    rr(ctx, -2, 5, 16, 3, 1.5);
    ctx.fill();
  }
}

function boatHull(ctx: CanvasRenderingContext2D, k: number) {
  ctx.beginPath();
  ctx.moveTo(30 * k, 0);
  ctx.quadraticCurveTo(18 * k, -12 * k, 4 * k, -12 * k);
  ctx.lineTo(-22 * k, -11 * k);
  ctx.quadraticCurveTo(-25 * k, 0, -22 * k, 11 * k);
  ctx.lineTo(4 * k, 12 * k);
  ctx.quadraticCurveTo(18 * k, 12 * k, 30 * k, 0);
  ctx.closePath();
}

function drawBoatBody(ctx: CanvasRenderingContext2D, v: VehicleLook) {
  const c = VEHICLE_COLORS.boat;
  ctx.save();
  ctx.translate(1, 4);
  ctx.fillStyle = v.shadow;
  boatHull(ctx, 1);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = PALETTE.wheel;
  rr(ctx, -29, -5, 8, 10, 2);
  ctx.fill();
  ctx.fillStyle = c.light;
  boatHull(ctx, 1);
  ctx.fill();
  ctx.fillStyle = c.body;
  boatHull(ctx, 0.86);
  ctx.fill();
  ctx.fillStyle = c.dark;
  rr(ctx, -12, -7.5, 8, 6, 2);
  ctx.fill();
  rr(ctx, -12, 1.5, 8, 6, 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.carGlass;
  ctx.beginPath();
  ctx.moveTo(3, -9);
  ctx.quadraticCurveTo(10, 0, 3, 9);
  ctx.lineTo(0, 8);
  ctx.quadraticCurveTo(6, 0, 0, -8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = c.light;
  rr(ctx, 12, -1.2, 10, 2.4, 1.2);
  ctx.fill();
}

function jetShape(ctx: CanvasRenderingContext2D) {
  ctx.beginPath();
  const pts: [number, number][] = [
    [34, 0],
    [20, -5],
    [6, -5],
    [-10, -26],
    [-17, -26],
    [-12, -5],
    [-21, -5],
    [-27, -13],
    [-32, -13],
    [-29, -4],
  ];
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  for (let i = pts.length - 1; i >= 1; i--) ctx.lineTo(pts[i]![0], -pts[i]![1]);
  ctx.closePath();
}

function drawJetBody(ctx: CanvasRenderingContext2D, v: VehicleLook) {
  const c = VEHICLE_COLORS.jet;
  // Flying high: the shadow drops away down-right in world space.
  ctx.save();
  ctx.rotate(-v.angle);
  ctx.translate(14, 24);
  ctx.rotate(v.angle);
  ctx.scale(0.85, 0.85);
  ctx.fillStyle = v.shadow;
  jetShape(ctx);
  ctx.fill();
  ctx.restore();

  const flick = 0.6 + 0.4 * Math.sin(v.time * 45);
  ctx.fillStyle = PALETTE.fire[1];
  ctx.beginPath();
  ctx.moveTo(-28, -3.5);
  ctx.lineTo(-38 - flick * 9, 0);
  ctx.lineTo(-28, 3.5);
  ctx.fill();
  ctx.fillStyle = PALETTE.fire[0];
  ctx.beginPath();
  ctx.moveTo(-28, -2);
  ctx.lineTo(-33 - flick * 5, 0);
  ctx.lineTo(-28, 2);
  ctx.fill();

  ctx.fillStyle = c.dark;
  jetShape(ctx);
  ctx.fill();
  ctx.fillStyle = c.body;
  ellipse(ctx, 2, 0, 31, 5.2);
  ctx.fillStyle = c.light;
  ellipse(ctx, 0, -1.5, 22, 1.6);
  ctx.fillStyle = PALETTE.taillight;
  circle(ctx, -14, -25, 2);
  circle(ctx, -14, 25, 2);
  ctx.fillStyle = PALETTE.carGlass;
  ellipse(ctx, 16, 0, 7.5, 3.2);
  ctx.fillStyle = c.light;
  ellipse(ctx, 18, -1, 3, 1);
  if (v.hasGun) {
    ctx.fillStyle = PALETTE.gunMetal;
    rr(ctx, 0, -10, 18, 3, 1.5);
    ctx.fill();
    rr(ctx, 0, 7, 18, 3, 1.5);
    ctx.fill();
  }
}

/** Front of the vehicle (for the headlight beam), or null for none. */
const BEAM_FROM: Record<VehicleId, number | null> = {
  car: 22,
  bike: 22,
  truck: 26,
  tank: null,
  boat: null,
  jet: null,
};

export function drawVehicle(ctx: CanvasRenderingContext2D, id: VehicleId, v: VehicleLook) {
  const from = BEAM_FROM[id];
  if (v.beam && from !== null) headlightBeam(ctx, from);
  if (id === "car") drawCarBody(ctx, v);
  else if (id === "bike") drawBikeBody(ctx, v);
  else if (id === "truck") drawTruckBody(ctx, v);
  else if (id === "tank") drawTankBody(ctx, v);
  else if (id === "boat") drawBoatBody(ctx, v);
  else drawJetBody(ctx, v);
  if (v.hasGun && (id === "car" || id === "truck" || id === "boat")) {
    ctx.globalAlpha = 1;
    roofGun(ctx);
  } else if (v.hasGun && id === "bike") {
    ctx.globalAlpha = 1;
    ctx.fillStyle = PALETTE.gunMetal;
    rr(ctx, -2, 6, 18, 3, 1.5);
    ctx.fill();
  }
}

// ---------------------------------------------------------------- chasers

export interface ChaserLook {
  kind: DinoKind;
  anim: number;
  time: number;
  id: number;
  shadow: string;
}

function drawDinoBody(ctx: CanvasRenderingContext2D, d: ChaserLook) {
  const C = CHASER_COLORS.dino;
  const run = d.anim;
  const stride = Math.sin(run) * 7;
  const sway = Math.sin(run * 0.5) * 7;
  const headBob = Math.sin(run * 0.5 + 1) * 1.5;
  ctx.fillStyle = d.shadow;
  ellipse(ctx, -4, 5, 30, 12);
  ctx.fillStyle = C.dark;
  ctx.beginPath();
  ctx.ellipse(-2 + stride, 11, 7, 3.6, 0, 0, TAU);
  ctx.ellipse(-2 - stride, -11, 7, 3.6, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = C.main;
  ctx.beginPath();
  ctx.moveTo(-6, -7);
  ctx.quadraticCurveTo(-26, -5 + sway * 0.5, -50, sway);
  ctx.quadraticCurveTo(-26, 5 + sway * 0.5, -6, 7);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(-3, 8, 8, 4.5, 0.3, 0, TAU);
  ctx.ellipse(-3, -8, 8, 4.5, -0.3, 0, TAU);
  ctx.fill();
  ellipse(ctx, 0, 0, 17, 9.5);
  const armLen = d.kind === "trex" ? 3 : 5;
  ctx.beginPath();
  ctx.ellipse(10, 8, armLen, 2, 0.6, 0, TAU);
  ctx.ellipse(10, -8, armLen, 2, -0.6, 0, TAU);
  ctx.fill();
  ellipse(ctx, 16, headBob * 0.5, 8, 5.5);
  const headR: [number, number] = d.kind === "trex" ? [12, 8] : [10, 5.8];
  ellipse(ctx, 26, headBob, headR[0], headR[1]);
  ctx.fillStyle = C.accent;
  ellipse(ctx, -2, 0, 13, 4);
  ctx.strokeStyle = C.dark;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = -10; i <= 8; i += 5) {
    ctx.moveTo(i, -3);
    ctx.lineTo(i + 2, 3);
  }
  ctx.stroke();
  ctx.fillStyle = C.eye;
  const ex = d.kind === "trex" ? 27 : 26;
  const ey = d.kind === "trex" ? 5 : 3.6;
  circle(ctx, ex, headBob - ey, 1.6);
  circle(ctx, ex, headBob + ey, 1.6);
}

function drawBullBody(ctx: CanvasRenderingContext2D, d: ChaserLook) {
  const C = CHASER_COLORS.bull;
  const stride = Math.sin(d.anim) * 6;
  const sway = Math.sin(d.anim * 0.5) * 5;
  ctx.fillStyle = d.shadow;
  ellipse(ctx, -2, 5, 28, 14);
  ctx.fillStyle = C.dark;
  ellipse(ctx, 10 + stride, -9, 5, 3.5);
  ellipse(ctx, 10 - stride, 9, 5, 3.5);
  ellipse(ctx, -13 - stride, -9, 5, 3.5);
  ellipse(ctx, -13 + stride, 9, 5, 3.5);
  ctx.strokeStyle = C.dark;
  ctx.lineWidth = 2.2;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-20, 0);
  ctx.quadraticCurveTo(-28, sway * 0.5, -32, sway);
  ctx.stroke();
  ctx.fillStyle = C.main;
  ellipse(ctx, -2, 0, 21, 12);
  ctx.fillStyle = C.dark;
  ellipse(ctx, 6, 0, 8, 9);
  ctx.fillStyle = C.main;
  ellipse(ctx, 18, 0, 8.5, 7.5);
  ctx.strokeStyle = C.accent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(17, -5);
  ctx.quadraticCurveTo(19, -16, 28, -14);
  ctx.moveTo(17, 5);
  ctx.quadraticCurveTo(19, 16, 28, 14);
  ctx.stroke();
  ctx.fillStyle = C.dark;
  ellipse(ctx, 25.5, 0, 3.5, 5);
  ctx.fillStyle = C.eye;
  circle(ctx, 21, -4.2, 1.7);
  circle(ctx, 21, 4.2, 1.7);
}

function drawYetiBody(ctx: CanvasRenderingContext2D, d: ChaserLook) {
  const C = CHASER_COLORS.yeti;
  const stride = Math.sin(d.anim) * 6;
  const swing = Math.sin(d.anim) * 5;
  ctx.fillStyle = d.shadow;
  ellipse(ctx, 0, 6, 22, 17);
  ctx.fillStyle = C.accent;
  ellipse(ctx, stride, -8, 6, 4);
  ellipse(ctx, -stride, 8, 6, 4);
  ctx.fillStyle = C.dark;
  ellipse(ctx, 4 - swing, -15, 9, 5, 0.2);
  ellipse(ctx, 4 + swing, 15, 9, 5, -0.2);
  ctx.fillStyle = C.accent;
  circle(ctx, 12 - swing, -15.5, 3.5);
  circle(ctx, 12 + swing, 15.5, 3.5);
  ctx.fillStyle = C.dark;
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU;
    circle(ctx, Math.cos(a) * 11, Math.sin(a) * 10, 5.5);
  }
  ctx.fillStyle = C.main;
  ellipse(ctx, 0, 0, 13, 12);
  circle(ctx, 10, 0, 8);
  ctx.fillStyle = C.accent;
  ellipse(ctx, 14, 0, 4, 5.5);
  ctx.fillStyle = C.eye;
  circle(ctx, 15.5, -2.3, 1.3);
  circle(ctx, 15.5, 2.3, 1.3);
}

function drawDroneBody(ctx: CanvasRenderingContext2D, d: ChaserLook) {
  const C = CHASER_COLORS.drone;
  ctx.fillStyle = d.shadow;
  circle(ctx, 8, 12, 17);
  ctx.strokeStyle = C.dark;
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-12, -12);
  ctx.lineTo(12, 12);
  ctx.moveTo(-12, 12);
  ctx.lineTo(12, -12);
  ctx.stroke();
  const corners: [number, number][] = [
    [12, -12],
    [12, 12],
    [-12, -12],
    [-12, 12],
  ];
  corners.forEach(([x, y], i) => {
    ctx.fillStyle = PALETTE.rotorBlur;
    circle(ctx, x, y, 8.5);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(d.time * 40 + i * 1.3 + d.id);
    ctx.strokeStyle = C.accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-7.5, 0);
    ctx.lineTo(7.5, 0);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = C.dark;
    circle(ctx, x, y, 2.2);
  });
  ctx.fillStyle = C.main;
  rr(ctx, -8, -8, 16, 16, 4);
  ctx.fill();
  ctx.fillStyle = C.dark;
  rr(ctx, -5, -5, 10, 10, 3);
  ctx.fill();
  ctx.fillStyle = C.eye;
  ctx.globalAlpha *= Math.sin(d.time * 9 + d.id) > -0.3 ? 1 : 0.3;
  circle(ctx, 7.5, 0, 2.6);
}

function drawSharkBody(ctx: CanvasRenderingContext2D, d: ChaserLook) {
  const C = CHASER_COLORS.shark;
  const sway = Math.sin(d.anim * 0.6) * 6;
  ctx.fillStyle = PALETTE.ripple;
  ellipse(ctx, 2, 0, 36, 16);
  ctx.fillStyle = d.shadow;
  ellipse(ctx, 0, 5, 30, 11);
  ctx.fillStyle = C.dark;
  ctx.beginPath();
  ctx.moveTo(8, -7);
  ctx.lineTo(-6, -21);
  ctx.lineTo(-2, -7);
  ctx.moveTo(8, 7);
  ctx.lineTo(-6, 21);
  ctx.lineTo(-2, 7);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-22, sway * 0.6);
  ctx.lineTo(-37, sway - 10);
  ctx.lineTo(-31, sway);
  ctx.lineTo(-37, sway + 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = C.main;
  ctx.beginPath();
  ctx.moveTo(31, 0);
  ctx.quadraticCurveTo(22, -9.5, 4, -9.5);
  ctx.quadraticCurveTo(-14, -7, -25, sway * 0.6);
  ctx.quadraticCurveTo(-14, 7, 4, 9.5);
  ctx.quadraticCurveTo(22, 9.5, 31, 0);
  ctx.fill();
  ctx.fillStyle = C.accent;
  ellipse(ctx, 12, 0, 11, 3);
  ctx.fillStyle = C.dark;
  ellipse(ctx, -3, sway * 0.15, 9, 2.2);
  ctx.fillStyle = C.eye;
  circle(ctx, 22, -5, 1.4);
  circle(ctx, 22, 5, 1.4);
}

function drawMissileBody(ctx: CanvasRenderingContext2D, d: ChaserLook) {
  const C = CHASER_COLORS.missile;
  const flick = 0.6 + 0.4 * Math.sin(d.time * 50 + d.id);
  ctx.fillStyle = d.shadow;
  rr(ctx, -14, 6, 32, 7, 3.5);
  ctx.fill();
  ctx.fillStyle = PALETTE.fire[2];
  ctx.beginPath();
  ctx.moveTo(-16, -3.5);
  ctx.lineTo(-26 - flick * 9, 0);
  ctx.lineTo(-16, 3.5);
  ctx.fill();
  ctx.fillStyle = PALETTE.fire[0];
  ctx.beginPath();
  ctx.moveTo(-16, -2);
  ctx.lineTo(-21 - flick * 5, 0);
  ctx.lineTo(-16, 2);
  ctx.fill();
  ctx.fillStyle = C.accent;
  ctx.beginPath();
  ctx.moveTo(-9, -3.5);
  ctx.lineTo(-18, -10);
  ctx.lineTo(-18, -3.5);
  ctx.moveTo(-9, 3.5);
  ctx.lineTo(-18, 10);
  ctx.lineTo(-18, 3.5);
  ctx.fill();
  ctx.fillStyle = C.main;
  rr(ctx, -18, -4, 31, 8, 4);
  ctx.fill();
  ctx.fillStyle = C.dark;
  rr(ctx, -18, 1.2, 31, 2.8, 1.4);
  ctx.fill();
  ctx.fillStyle = C.accent;
  rr(ctx, -4, -4, 3, 8, 1);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(12, -4);
  ctx.quadraticCurveTo(21, -3, 24, 0);
  ctx.quadraticCurveTo(21, 3, 12, 4);
  ctx.closePath();
  ctx.fill();
}

export function drawChaser(ctx: CanvasRenderingContext2D, id: ChaserId, d: ChaserLook) {
  if (id === "dino") drawDinoBody(ctx, d);
  else if (id === "bull") drawBullBody(ctx, d);
  else if (id === "yeti") drawYetiBody(ctx, d);
  else if (id === "drone") drawDroneBody(ctx, d);
  else if (id === "shark") drawSharkBody(ctx, d);
  else drawMissileBody(ctx, d);
}

// ---------------------------------------------------------------- shop icons

function prepIcon(ctx: CanvasRenderingContext2D, w: number, h: number, dpr: number, len: number) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const k = Math.min(w / len, h / (len * 0.75));
  ctx.translate(w / 2, h / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.scale(k, k);
}

export function drawVehicleIcon(ctx: CanvasRenderingContext2D, id: VehicleId, w: number, h: number, dpr: number) {
  prepIcon(ctx, w, h, dpr, 80);
  drawVehicle(ctx, id, {
    angle: -Math.PI / 2,
    braking: false,
    hasGun: false,
    time: 0.3,
    speed: 0,
    shadow: PALETTE.iconShadow,
    beam: false,
  });
}

export function drawChaserIcon(ctx: CanvasRenderingContext2D, id: ChaserId, w: number, h: number, dpr: number) {
  prepIcon(ctx, w, h, dpr, id === "dino" ? 86 : 76);
  if (id === "dino") ctx.translate(10, 0);
  drawChaser(ctx, id, { kind: "raptor", anim: 1, time: 0.2, id: 1, shadow: PALETTE.iconShadow });
}
