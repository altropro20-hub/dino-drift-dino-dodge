import type { Dino, GameState, Pickup } from "./engine";
import { PALETTE } from "./palette";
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

function drawCrater(ctx: CanvasRenderingContext2D, scale: number) {
  ctx.fillStyle = PALETTE.crater;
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

function drawDino(ctx: CanvasRenderingContext2D, d: Dino, time: number) {
  const s = d.kind === "trex" ? 1.5 : 1;
  const run = d.anim;
  const stride = Math.sin(run) * 7;
  const sway = Math.sin(run * 0.5) * 7;
  const headBob = Math.sin(run * 0.5 + 1) * 1.5;

  ctx.save();
  ctx.translate(d.x, d.y);
  ctx.rotate(d.angle);
  ctx.scale(s, s);

  // shadow
  ctx.fillStyle = PALETTE.shadow;
  ctx.beginPath();
  ctx.ellipse(-4, 5, 30, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // legs / feet
  ctx.fillStyle = PALETTE.dinoDark;
  ctx.beginPath();
  ctx.ellipse(-2 + stride, 11, 7, 3.6, 0, 0, Math.PI * 2);
  ctx.ellipse(-2 - stride, -11, 7, 3.6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = PALETTE.dino;
  // tail
  ctx.beginPath();
  ctx.moveTo(-6, -7);
  ctx.quadraticCurveTo(-26, -5 + sway * 0.5, -50, sway);
  ctx.quadraticCurveTo(-26, 5 + sway * 0.5, -6, 7);
  ctx.closePath();
  ctx.fill();
  // thighs
  ctx.beginPath();
  ctx.ellipse(-3, 8, 8, 4.5, 0.3, 0, Math.PI * 2);
  ctx.ellipse(-3, -8, 8, 4.5, -0.3, 0, Math.PI * 2);
  ctx.fill();
  // body
  ctx.beginPath();
  ctx.ellipse(0, 0, 17, 9.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // arms
  const armLen = d.kind === "trex" ? 3 : 5;
  ctx.beginPath();
  ctx.ellipse(10, 8, armLen, 2, 0.6, 0, Math.PI * 2);
  ctx.ellipse(10, -8, armLen, 2, -0.6, 0, Math.PI * 2);
  ctx.fill();
  // neck + head
  ctx.beginPath();
  ctx.ellipse(16, headBob * 0.5, 8, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  const headR: [number, number] = d.kind === "trex" ? [12, 8] : [10, 5.8];
  ctx.beginPath();
  ctx.ellipse(26, headBob, headR[0], headR[1], 0, 0, Math.PI * 2);
  ctx.fill();
  // back ridge
  ctx.fillStyle = PALETTE.dinoBack;
  ctx.beginPath();
  ctx.ellipse(-2, 0, 13, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.dinoDark;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = -10; i <= 8; i += 5) {
    ctx.moveTo(i, -3);
    ctx.lineTo(i + 2, 3);
  }
  ctx.stroke();
  // eyes
  ctx.fillStyle = PALETTE.dinoEye;
  const ex = d.kind === "trex" ? 27 : 26;
  const ey = d.kind === "trex" ? 5 : 3.6;
  ctx.beginPath();
  ctx.arc(ex, headBob - ey, 1.6, 0, Math.PI * 2);
  ctx.arc(ex, headBob + ey, 1.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  if (d.stun > 0) {
    ctx.save();
    ctx.translate(d.x, d.y);
    ctx.fillStyle = PALETTE.text;
    for (let i = 0; i < 3; i++) {
      const a = time * 6 + (i * Math.PI * 2) / 3;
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

function drawCar(ctx: CanvasRenderingContext2D, state: GameState) {
  const p = state.player;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);

  // headlight cone
  const grad = ctx.createLinearGradient(24, 0, 130, 0);
  grad.addColorStop(0, "rgba(255,255,240,0.35)");
  grad.addColorStop(1, "rgba(255,255,240,0)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(22, -8);
  ctx.lineTo(130, -42);
  ctx.lineTo(130, 42);
  ctx.lineTo(22, 8);
  ctx.closePath();
  ctx.fill();

  if (p.invuln > 0 && Math.floor(state.time * 18) % 2 === 0) ctx.globalAlpha = 0.45;

  // shadow
  ctx.fillStyle = PALETTE.shadow;
  roundRect(ctx, -22, -10, 48, 26, 8);
  ctx.fill();

  // wheels
  ctx.fillStyle = PALETTE.wheel;
  for (const [wx, wy] of [
    [12, -13],
    [12, 13],
    [-13, -13],
    [-13, 13],
  ] as const) {
    roundRect(ctx, wx - 5, wy - 3, 10, 6, 2);
    ctx.fill();
  }

  // body
  ctx.fillStyle = PALETTE.carBodyDark;
  roundRect(ctx, -24, -12.5, 48, 25, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.carBody;
  roundRect(ctx, -23, -11.5, 46, 21.5, 7);
  ctx.fill();
  ctx.fillStyle = PALETTE.carHighlight;
  roundRect(ctx, 8, -8, 12, 3, 1.5);
  ctx.fill();

  // glass + roof
  ctx.fillStyle = PALETTE.carGlass;
  roundRect(ctx, -13, -9.5, 24, 19, 4);
  ctx.fill();
  ctx.fillStyle = PALETTE.carRoof;
  roundRect(ctx, -10, -8.5, 15, 17, 3);
  ctx.fill();

  // lights
  ctx.fillStyle = PALETTE.headlight;
  roundRect(ctx, 20, -10, 3.5, 5, 1.5);
  ctx.fill();
  roundRect(ctx, 20, 5, 3.5, 5, 1.5);
  ctx.fill();
  ctx.fillStyle = PALETTE.taillight;
  ctx.globalAlpha *= p.braking ? 1 : 0.55;
  roundRect(ctx, -24, -10, 3, 5, 1.2);
  ctx.fill();
  roundRect(ctx, -24, 5, 3, 5, 1.2);
  ctx.fill();

  if (state.gun.has) {
    ctx.globalAlpha = 1;
    ctx.fillStyle = PALETTE.gunMetal;
    ctx.beginPath();
    ctx.arc(-3, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();
    roundRect(ctx, -2, -2, 24, 4, 1.5);
    ctx.fill();
    ctx.fillStyle = PALETTE.gunMetalLight;
    roundRect(ctx, 2, -1, 16, 1.5, 0.75);
    ctx.fill();
  }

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

function drawPickups(ctx: CanvasRenderingContext2D, state: GameState) {
  for (const pk of state.pickups) {
    const pop = Math.min(1, pk.age / 0.3);
    ctx.save();
    ctx.translate(pk.x, pk.y);
    ctx.scale(pop, pop);
    if (pk.kind === "coin") drawCoin(ctx, pk, state.time);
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

function drawParticles(ctx: CanvasRenderingContext2D, state: GameState) {
  for (const pt of state.particles) {
    const t = Math.max(0, pt.life / pt.maxLife);
    ctx.globalAlpha = Math.min(1, t * 1.4);
    if (pt.kind === "fire") {
      ctx.fillStyle = PALETTE.fire[t > 0.66 ? 0 : t > 0.33 ? 1 : 2];
    } else if (pt.kind === "smoke") {
      ctx.fillStyle = PALETTE.smoke;
    } else if (pt.kind === "dust") {
      ctx.fillStyle = PALETTE.dust;
      ctx.globalAlpha = t * 0.45;
    } else {
      ctx.fillStyle = PALETTE.dino;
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
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = PALETTE.ground;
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
      ctx.drawImage(getChunk(cx, cy), cx * CHUNK, cy * CHUNK);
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
      ctx.fillStyle = PALETTE.footprint;
      drawFootprint(ctx, d.scale);
    } else {
      ctx.globalAlpha = a * 0.9;
      drawCrater(ctx, d.scale);
    }
    ctx.restore();
  }
  ctx.globalAlpha = 1;

  // skid marks
  ctx.strokeStyle = PALETTE.skid;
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
  for (const d of state.dinos) drawDino(ctx, d, state.time);
  drawBullets(ctx, state);
  drawCar(ctx, state);
  drawParticles(ctx, state);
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
