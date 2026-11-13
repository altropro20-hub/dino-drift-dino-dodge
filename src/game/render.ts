import type { Dino, GameState, Pickup } from "./engine";
import { VEHICLES } from "./config";
import { CHASER_COLORS, PALETTE, THEMES, type ThemeColors } from "./palette";
import { drawChaser, drawVehicle } from "./sprites";
import { CHUNK, getChunk } from "./world";

export interface Joystick {
  ox: number;
  oy: number;
  x: number;
  y: number;
}

export interface RenderOptions {
  cssW: number;
  cssH: number;
  dpr: number;
  zoom: number;
  joystick: Joystick | null;
  showIndicators: boolean;
}

const DISPLAY_FONT = "'Lilita One', 'Baloo 2', system-ui, sans-serif";

function drawFootprint(ctx: CanvasRenderingContext2D, scale: number) {
  ctx.beginPath();
  ctx.ellipse(-1 * scale, 0, 3 * scale, 2.4 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  for (const a of [-0.55, 0, 0.55]) {
    ctx.beginPath();
    ctx.ellipse(
      Math.cos(a) * 5 * scale,
      Math.sin(a) * 5 * scale,
      2.4 * scale,
      1.1 * scale,
      a,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
}

function drawCrater(ctx: CanvasRenderingContext2D, scale: number, T: ThemeColors) {
  if (!T.crater) return; // nothing to scorch on water or in the sky
  ctx.fillStyle = T.crater;
  ctx.beginPath();
  for (let i = 0; i <= 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const r = (i % 2 ? 26 : 34) * scale;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i) ctx.lineTo(px, py);
    else ctx.moveTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  // bones
  ctx.strokeStyle = PALETTE.bone;
  ctx.fillStyle = PALETTE.bone;
  ctx.lineWidth = 3 * scale;
  ctx.lineCap = "round";
  const bone = (x: number, y: number, a: number, len: number) => {
    const dx = Math.cos(a) * len;
    const dy = Math.sin(a) * len;
    ctx.beginPath();
    ctx.moveTo(x - dx, y - dy);
    ctx.lineTo(x + dx, y + dy);
    ctx.stroke();
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(x + dx * s, y + dy * s, 2.6 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  bone(-6 * scale, -4 * scale, 0.5, 9 * scale);
  bone(7 * scale, 6 * scale, -0.9, 7 * scale);
}

function drawChaserAt(ctx: CanvasRenderingContext2D, state: GameState, d: Dino, T: ThemeColors) {
  const c = state.chaser;
  const s = d.kind === "trex" ? c.radius[1] / c.radius[0] : 1;
  ctx.save();
  ctx.translate(d.x, d.y);
  ctx.rotate(d.angle);
  ctx.scale(s, s);
  drawChaser(ctx, state.chaserId, { kind: d.kind, anim: d.anim, time: state.time, id: d.id, shadow: T.shadow });
  ctx.restore();

  if (d.stun > 0) {
    ctx.save();
    ctx.translate(d.x, d.y);
    ctx.fillStyle = PALETTE.text;
    for (let i = 0; i < 3; i++) {
      const a = state.time * 6 + (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 16 * s, Math.sin(a) * 16 * s - 4, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawPlayer(ctx: CanvasRenderingContext2D, state: GameState, T: ThemeColors) {
  const p = state.player;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  if (p.invuln > 0 && Math.floor(state.time * 18) % 2 === 0) ctx.globalAlpha = 0.45;
  drawVehicle(ctx, state.vehicle, {
    angle: p.angle,
    braking: p.braking,
    hasGun: state.gun.has,
    time: state.time,
    speed: Math.hypot(p.vx, p.vy),
    shadow: T.shadow,
    beam: true,
  });
  ctx.restore();
}

function drawCoin(ctx: CanvasRenderingContext2D, pk: Pickup, time: number) {
  const phase = time * 3 + pk.id * 0.9;
  const bob = Math.sin(phase) * 3;
  const spin = Math.abs(Math.cos(phase * 0.8));
  ctx.fillStyle = PALETTE.shadow;
  ctx.beginPath();
  ctx.ellipse(0, 11, 10 * (0.5 + spin * 0.5), 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.translate(0, bob - 4);
  ctx.scale(0.25 + spin * 0.75, 1);
  ctx.fillStyle = PALETTE.coinDark;
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.coin;
  ctx.beginPath();
  ctx.arc(-1, -1, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.coinDark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(-1, -1, 6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.coinShine;
  ctx.beginPath();
  ctx.ellipse(-5, -5, 2.2, 3.4, 0.6, 0, Math.PI * 2);
  ctx.fill();
}

function drawGlow(ctx: CanvasRenderingContext2D, time: number, r: number) {
  const pulse = 1 + Math.sin(time * 5) * 0.12;
  ctx.fillStyle = PALETTE.pickupGlow;
  ctx.beginPath();
  ctx.arc(0, 0, r * pulse, 0, Math.PI * 2);
  ctx.fill();
}

function drawGunPickup(ctx: CanvasRenderingContext2D, pk: Pickup, time: number) {
  drawGlow(ctx, time, 30);
  ctx.translate(0, Math.sin(time * 3) * 2);
  ctx.rotate(-0.35);
  ctx.fillStyle = PALETTE.shadow;
  roundRect(ctx, -14, 4, 32, 12, 4);
  ctx.fill();
  // barrel + slide
  ctx.fillStyle = PALETTE.gunMetal;
  roundRect(ctx, -14, -9, 32, 10, 3);
  ctx.fill();
  ctx.fillStyle = PALETTE.gunMetalLight;
  roundRect(ctx, -10, -8, 24, 3, 1.5);
  ctx.fill();
  // grip
  ctx.fillStyle = PALETTE.gunGrip;
  ctx.beginPath();
  ctx.moveTo(-13, 0);
  ctx.lineTo(-4, 0);
  ctx.lineTo(-1, 13);
  ctx.lineTo(-11, 13);
  ctx.closePath();
  ctx.fill();
  // trigger guard
  ctx.strokeStyle = PALETTE.gunMetal;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(1, 2, 4, 0, Math.PI);
  ctx.stroke();
  void pk;
}

function drawAmmoPickup(ctx: CanvasRenderingContext2D, pk: Pickup, time: number) {
  drawGlow(ctx, time + pk.id, 26);
  ctx.fillStyle = PALETTE.shadow;
  roundRect(ctx, -15, -6, 32, 22, 4);
  ctx.fill();
  ctx.fillStyle = PALETTE.ammoBoxDark;
  roundRect(ctx, -16, -12, 32, 24, 4);
  ctx.fill();
  ctx.fillStyle = PALETTE.ammoBox;
  roundRect(ctx, -14, -10, 28, 20, 3);
  ctx.fill();
  for (const bx of [-8, 0, 8]) {
    ctx.fillStyle = PALETTE.bulletCasing;
    roundRect(ctx, bx - 2.5, -4, 5, 10, 1);
    ctx.fill();
    ctx.fillStyle = PALETTE.bullet;
    ctx.beginPath();
    ctx.ellipse(bx, -4, 2.5, 3.5, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }
}

function drawMagnetPickup(ctx: CanvasRenderingContext2D, t: number) {
  ctx.fillStyle = PALETTE.pickupGlow;
  ctx.beginPath();
  ctx.arc(0, 0, 24 + Math.sin(t * 6) * 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineCap = "butt";
  ctx.lineWidth = 8;
  ctx.strokeStyle = PALETTE.magnetRed;
  ctx.beginPath();
  ctx.arc(0, -2, 10, Math.PI, 0, false);
  ctx.moveTo(-10, -2);
  ctx.lineTo(-10, 8);
  ctx.moveTo(10, -2);
  ctx.lineTo(10, 8);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.magnetTip;
  ctx.beginPath();
  ctx.moveTo(-10, 8);
  ctx.lineTo(-10, 14);
  ctx.moveTo(10, 8);
  ctx.lineTo(10, 14);
  ctx.stroke();
}

function drawMagnetAura(ctx: CanvasRenderingContext2D, state: GameState) {
  if (state.magnet <= 0) return;
  const p = state.player;
  ctx.save();
  ctx.strokeStyle = PALETTE.pickupIndicator;
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 8]);
  ctx.lineDashOffset = -state.time * 60;
  ctx.beginPath();
  ctx.arc(p.x, p.y, state.stats.radius + 22 + Math.sin(state.time * 10) * 3, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawNitroPickup(ctx: CanvasRenderingContext2D, t: number) {
  ctx.fillStyle = PALETTE.pickupGlow;
  ctx.beginPath();
  ctx.arc(0, 0, 24 + Math.sin(t * 6) * 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.nitroBody;
  ctx.fillRect(-7, -10, 14, 24);
  ctx.fillStyle = PALETTE.nitroCap;
  ctx.fillRect(-4, -16, 8, 6);
  ctx.fillStyle = PALETTE.nitroFlame;
  ctx.fillRect(-7, 0, 14, 4);
}

function drawShieldPickup(ctx: CanvasRenderingContext2D, t: number) {
  ctx.fillStyle = PALETTE.pickupGlow;
  ctx.beginPath();
  ctx.arc(0, 0, 24 + Math.sin(t * 6) * 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.shieldCyan;
  ctx.strokeStyle = PALETTE.nitroCap;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.lineTo(12, -9);
  ctx.quadraticCurveTo(11, 8, 0, 15);
  ctx.quadraticCurveTo(-11, 8, -12, -9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawBoostFx(ctx: CanvasRenderingContext2D, state: GameState) {
  const p = state.player;
  const r = state.stats.radius;
  if (state.shield) {
    ctx.save();
    ctx.globalAlpha = 0.35 + Math.sin(state.time * 8) * 0.1;
    ctx.fillStyle = PALETTE.shieldCyan;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r + 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = PALETTE.shieldCyan;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }
  if (state.nitro > 0) {
    const fx = Math.cos(p.angle), fy = Math.sin(p.angle);
    ctx.save();
    for (let i = 0; i < 6; i++) {
      const k = r * 0.9 + i * 9 + Math.random() * 6;
      ctx.globalAlpha = 0.8 - i * 0.12;
      ctx.fillStyle = PALETTE.nitroFlame;
      ctx.beginPath();
      ctx.arc(p.x - fx * k, p.y - fy * k, 8 - i, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawPickups(ctx: CanvasRenderingContext2D, state: GameState) {
  drawMagnetAura(ctx, state);
  drawBoostFx(ctx, state);
  for (const pk of state.pickups) {
    const pop = Math.min(1, pk.age / 0.3);
    ctx.save();
    ctx.translate(pk.x, pk.y);
    ctx.scale(pop, pop);
    if (pk.kind === "coin") drawCoin(ctx, pk, state.time);
    else if (pk.kind === "magnet") drawMagnetPickup(ctx, state.time);
    else if (pk.kind === "nitro") drawNitroPickup(ctx, state.time);
    else if (pk.kind === "shield") drawShieldPickup(ctx, state.time);
    else if (pk.kind === "gun") drawGunPickup(ctx, pk, state.time);
    else drawAmmoPickup(ctx, pk, state.time);
    ctx.restore();
  }
}

function drawBullets(ctx: CanvasRenderingContext2D, state: GameState) {
  ctx.lineCap = "round";
  for (const b of state.bullets) {
    const sp = Math.hypot(b.vx, b.vy) || 1;
    const tx = (b.vx / sp) * 22;
    const ty = (b.vy / sp) * 22;
    ctx.strokeStyle = PALETTE.bulletTrail;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(b.x - tx, b.y - ty);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.strokeStyle = PALETTE.bullet;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(b.x - tx * 0.4, b.y - ty * 0.4);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
}

function drawParticles(ctx: CanvasRenderingContext2D, state: GameState, T: ThemeColors) {
  for (const pt of state.particles) {
    const t = Math.max(0, pt.life / pt.maxLife);
    ctx.globalAlpha = Math.min(1, t * 1.4);
    if (pt.kind === "fire") {
      ctx.fillStyle = PALETTE.fire[t > 0.66 ? 0 : t > 0.33 ? 1 : 2];
    } else if (pt.kind === "smoke") {
      ctx.fillStyle = PALETTE.smoke;
    } else if (pt.kind === "dust") {
      ctx.fillStyle = T.dust;
      ctx.globalAlpha = t * 0.45;
    } else {
      ctx.fillStyle = CHASER_COLORS[state.chaserId].main;
    }
    const size = pt.kind === "smoke" ? pt.size * (1.6 - t * 0.6) : pt.size * (0.5 + t * 0.5);
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawTexts(ctx: CanvasRenderingContext2D, state: GameState) {
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const t of state.texts) {
    const k = t.life / t.maxLife;
    const pop = k > 0.85 ? 1 + (k - 0.85) * 3 : 1;
    const size = (t.big ? 54 : 34) * pop;
    ctx.globalAlpha = Math.min(1, k * 2.5);
    ctx.font = `${size}px ${DISPLAY_FONT}`;
    ctx.lineWidth = t.big ? 9 : 7;
    ctx.lineJoin = "round";
    ctx.strokeStyle = PALETTE.textInk;
    ctx.strokeText(t.text, t.x, t.y);
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.globalAlpha = 1;
}

function drawIndicators(ctx: CanvasRenderingContext2D, state: GameState, o: RenderOptions) {
  const targets: { x: number; y: number; color: string }[] = [];
  for (const pk of state.pickups) {
    if (pk.kind !== "coin") targets.push({ x: pk.x, y: pk.y, color: PALETTE.pickupIndicator });
  }
  for (const d of state.dinos) targets.push({ x: d.x, y: d.y, color: PALETTE.indicator });
  const { cssW, cssH, zoom } = o;
  const pad = 22;
  const topPad = 110;
  for (const d of targets) {
    const sx = (d.x - state.cam.x) * zoom + cssW / 2;
    const sy = (d.y - state.cam.y) * zoom + cssH / 2;
    if (sx > -10 && sx < cssW + 10 && sy > -10 && sy < cssH + 10) continue;
    const cx = cssW / 2;
    const cy = cssH / 2;
    const dx = sx - cx;
    const dy = sy - cy;
    const scaleX = (cssW / 2 - pad) / Math.abs(dx || 1e-6);
    const scaleY = (dy < 0 ? cssH / 2 - topPad : cssH / 2 - pad) / Math.abs(dy || 1e-6);
    const k = Math.min(scaleX, scaleY);
    const ix = cx + dx * k;
    const iy = cy + dy * k;
    const ang = Math.atan2(dy, dx);
    const dist = Math.hypot(d.x - state.player.x, d.y - state.player.y);
    const size = Math.max(7, 14 - dist / 120);
    ctx.save();
    ctx.translate(ix, iy);
    ctx.rotate(ang);
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = d.color;
    ctx.beginPath();
    ctx.moveTo(size, 0);
    ctx.lineTo(-size * 0.8, -size * 0.8);
    ctx.lineTo(-size * 0.4, 0);
    ctx.lineTo(-size * 0.8, size * 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

export function renderGame(ctx: CanvasRenderingContext2D, state: GameState, o: RenderOptions) {
  const { cssW, cssH, dpr, zoom } = o;
  const theme = VEHICLES[state.vehicle].theme;
  const T = THEMES[theme];
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = T.ground;
  ctx.fillRect(0, 0, cssW, cssH);

  const shakeX = (Math.random() - 0.5) * state.shake;
  const shakeY = (Math.random() - 0.5) * state.shake;

  ctx.save();
  ctx.translate(cssW / 2 + shakeX, cssH / 2 + shakeY);
  ctx.scale(zoom, zoom);
  ctx.translate(-state.cam.x, -state.cam.y);

  // ground chunks (endless world)
  const halfW = cssW / (2 * zoom) + 20;
  const halfH = cssH / (2 * zoom) + 20;
  const x0 = Math.floor((state.cam.x - halfW) / CHUNK);
  const x1 = Math.floor((state.cam.x + halfW) / CHUNK);
  const y0 = Math.floor((state.cam.y - halfH) / CHUNK);
  const y1 = Math.floor((state.cam.y + halfH) / CHUNK);
  for (let cx = x0; cx <= x1; cx++) {
    for (let cy = y0; cy <= y1; cy++) {
      ctx.drawImage(getChunk(cx, cy, theme), cx * CHUNK, cy * CHUNK);
    }
  }

  // decals
  for (const d of state.decals) {
    const a = Math.min(1, d.life / d.maxLife / 0.3);
    ctx.save();
    ctx.translate(d.x, d.y);
    ctx.rotate(d.angle);
    if (d.kind === "footprint") {
      ctx.globalAlpha = a * 0.55;
      ctx.fillStyle = T.footprint;
      drawFootprint(ctx, d.scale);
    } else {
      ctx.globalAlpha = a * 0.9;
      drawCrater(ctx, d.scale, T);
    }
    ctx.restore();
  }
  ctx.globalAlpha = 1;

  // skid marks
  ctx.strokeStyle = T.skid;
  ctx.lineWidth = 4.5;
  ctx.lineCap = "round";
  for (const s of state.skids) {
    ctx.globalAlpha = Math.min(0.5, (s.life / 5) * 0.5);
    ctx.beginPath();
    ctx.moveTo(s.x1, s.y1);
    ctx.lineTo(s.x2, s.y2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  drawPickups(ctx, state);
  for (const d of state.dinos) drawChaserAt(ctx, state, d, T);
  drawBullets(ctx, state);
  drawPlayer(ctx, state, T);
  drawParticles(ctx, state, T);
  drawTexts(ctx, state);
  ctx.restore();

  if (o.showIndicators) drawIndicators(ctx, state, o);

  if (o.joystick) {
    const j = o.joystick;
    const dx = j.x - j.ox;
    const dy = j.y - j.oy;
    const len = Math.hypot(dx, dy);
    const max = 46;
    const k = len > max ? max / len : 1;
    ctx.fillStyle = PALETTE.joystick;
    ctx.beginPath();
    ctx.arc(j.ox, j.oy, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.joystickKnob;
    ctx.beginPath();
    ctx.arc(j.ox + dx * k, j.oy + dy * k, 22, 0, Math.PI * 2);
    ctx.fill();
  }
}
