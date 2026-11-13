import { describe, expect, it } from "vitest";

import { DIFFICULTIES, PICKUPS, getLevelSettings, type Difficulty } from "@/game/config";
import {
  NO_INPUT,
  createGame,
  spawnDino,
  spawnPickup,
  step,
  type Dino,
  type GameState,
} from "@/game/engine";

function placeDino(state: GameState, x: number, y: number, vx: number): Dino {
  const d = spawnDino(state, "raptor");
  d.x = x;
  d.y = y;
  d.vx = vx;
  d.vy = 0;
  d.angle = vx > 0 ? 0 : Math.PI;
  d.age = 5;
  d.stun = 5; // keep them sliding straight instead of steering
  return d;
}

function freshGame(level = 1) {
  return createGame("normal", level, { seed: 42, initialDinos: 0, view: { w: 600, h: 1000 } });
}

describe("dino clash rules", () => {
  it("two dinos colliding are both removed and count as one clash", () => {
    const g = freshGame();
    placeDino(g, 300, 0, 300);
    placeDino(g, 330, 0, -300);
    // freeze spawning for the test
    g.spawnTimer = 999;
    g.sinceSpawn = -999;
    step(g, 1 / 60, NO_INPUT);
    expect(g.crashes).toBe(1);
    expect(g.dinos.length).toBe(0);
  });

  it("reaching the clash target wins the level", () => {
    const g = freshGame();
    g.crashes = g.target - 1;
    g.spawnTimer = 999;
    g.sinceSpawn = -999;
    placeDino(g, 300, 0, 300);
    placeDino(g, 330, 0, -300);
    step(g, 1 / 60, NO_INPUT);
    expect(g.status).toBe("won");
  });

  it("a dino biting the car reduces health and health 0 loses", () => {
    const g = freshGame();
    g.spawnTimer = 999;
    g.sinceSpawn = -999;
    g.player.health = 10;
    const d = spawnDino(g, "raptor");
    d.x = g.player.x;
    d.y = g.player.y + 20;
    d.age = 5;
    step(g, 1 / 60, NO_INPUT);
    expect(g.player.health).toBe(0);
    expect(g.status).toBe("lost");
  });
});

describe("dino spawning", () => {
  it("new dinos appear outside the visible area (from the corners)", () => {
    const g = freshGame();
    for (let i = 0; i < 50; i++) {
      const d = spawnDino(g);
      const insideX = Math.abs(d.x - g.cam.x) < g.view.w / 2;
      const insideY = Math.abs(d.y - g.cam.y) < g.view.h / 2;
      expect(insideX && insideY).toBe(false);
    }
  });
});

describe("difficulty", () => {
  it("harder difficulty means faster dinos", () => {
    expect(DIFFICULTIES.hard.dinoSpeed).toBeGreaterThan(DIFFICULTIES.normal.dinoSpeed);
    expect(DIFFICULTIES.normal.dinoSpeed).toBeGreaterThan(DIFFICULTIES.easy.dinoSpeed);
  });

  it("higher levels need more clashes and allow more dinos", () => {
    const l1 = getLevelSettings("normal", 1);
    const l5 = getLevelSettings("normal", 5);
    expect(l1.target).toBe(3);
    expect(l5.target).toBe(7);
    expect(l5.maxDinos).toBeGreaterThan(l1.maxDinos);
  });
});

function quietGame(difficulty: Difficulty) {
  const g = createGame(difficulty, 1, { seed: 7, initialDinos: 0, view: { w: 600, h: 1000 } });
  g.invincible = true;
  g.spawnTimer = 1e9;
  g.sinceSpawn = -1e9;
  return g;
}

function run(g: GameState, seconds: number, fire = false) {
  for (let t = 0; t < seconds; t += 1 / 30) {
    g.spawnTimer = 1e9;
    g.sinceSpawn = -1e9;
    step(g, 1 / 30, { ...NO_INPUT, throttle: 0, fire });
  }
}

/** Put a pickup right under the car so the next step grabs it. */
function dropOnCar(g: GameState, kind: "coin" | "gun" | "ammo") {
  const pk = spawnPickup(g, kind);
  pk.x = g.player.x;
  pk.y = g.player.y;
}

describe("coins", () => {
  it.each(["easy", "normal", "hard"] as const)("coins appear on %s", (diff) => {
    const g = quietGame(diff);
    run(g, 2);
    expect(g.pickups.some((p) => p.kind === "coin")).toBe(true);
  });

  it("driving over a coin collects it", () => {
    const g = quietGame("easy");
    dropOnCar(g, "coin");
    step(g, 1 / 60, NO_INPUT);
    expect(g.coins).toBe(1);
  });
});

describe("gun (every difficulty)", () => {
  it.each(["easy", "normal", "hard"] as const)("a gun appears on %s", (diff) => {
    const g = quietGame(diff);
    run(g, PICKUPS.gunDelay + 1);
    expect(g.pickups.some((p) => p.kind === "gun")).toBe(true);
  });

  it("picking up the gun loads 12 bullets", () => {
    const g = quietGame("hard");
    dropOnCar(g, "gun");
    step(g, 1 / 60, NO_INPUT);
    expect(g.gun.has).toBe(true);
    expect(g.gun.ammo).toBe(12);
  });

  it("each shot uses one bullet and bullets run out", () => {
    const g = quietGame("hard");
    g.gun.has = true;
    g.gun.ammo = 3;
    g.ammoTimer = 1e9;
    run(g, 3, true);
    expect(g.gun.ammo).toBe(0);
  });

  it("without the gun, fire does nothing", () => {
    const g = quietGame("hard");
    run(g, 1, true);
    expect(g.bullets.length).toBe(0);
  });

  it("shooting a dino removes it but does not count as a clash", () => {
    const g = quietGame("hard");
    g.gun.has = true;
    g.gun.ammo = 5;
    const d = spawnDino(g, "raptor");
    d.x = g.player.x + Math.cos(g.player.angle) * 200;
    d.y = g.player.y + Math.sin(g.player.angle) * 200;
    d.age = 5;
    d.stun = 5;
    run(g, 0.5, true);
    expect(g.dinos.length).toBe(0);
    expect(g.crashes).toBe(0);
  });
});

describe("bullet boxes", () => {
  it("bullet boxes only appear once you have the gun", () => {
    const g = quietGame("hard");
    g.gunTimer = 1e9; // keep the gun from spawning
    run(g, 20);
    expect(g.pickups.some((p) => p.kind === "ammo")).toBe(false);
    g.gun.has = true;
    g.gun.ammo = 0;
    run(g, PICKUPS.ammoEvery + 1);
    expect(g.pickups.some((p) => p.kind === "ammo")).toBe(true);
  });

  it("a bullet box adds 8 bullets, up to the 30 max", () => {
    const g = quietGame("hard");
    g.gun.has = true;
    g.gun.ammo = 2;
    dropOnCar(g, "ammo");
    step(g, 1 / 60, NO_INPUT);
    expect(g.gun.ammo).toBe(10);
    g.gun.ammo = 27;
    dropOnCar(g, "ammo");
    step(g, 1 / 60, NO_INPUT);
    expect(g.gun.ammo).toBe(30);
  });
});

import { describe as d2, it as i2, expect as e2 } from "vitest";
d2("coin magnet", () => {
  i2("lasts 4 seconds", async () => {
    const { PICKUPS } = await import("@/game/config");
    e2(PICKUPS.magnetDuration).toBe(4);
  });
});

describe("Hard-mode blockers", () => {
  it.each(["easy", "normal"] as const)("no hunter blocks your front on %s", (diff) => {
    const g = createGame(diff, 5, { seed: 7, initialDinos: 0, view: { w: 600, h: 1000 } });
    for (let i = 0; i < 40; i++) spawnDino(g);
    expect(g.dinos.every((d) => d.role === "chase")).toBe(true);
  });

  it("on Hard some hunters come to block you, others chase", () => {
    const g = createGame("hard", 5, { seed: 7, initialDinos: 0, view: { w: 600, h: 1000 } });
    for (let i = 0; i < 40; i++) spawnDino(g);
    expect(g.dinos.some((d) => d.role === "block")).toBe(true);
    expect(g.dinos.some((d) => d.role === "chase")).toBe(true);
  });

  it("a blocker spawns off-screen in front of the car", () => {
    const g = createGame("hard", 1, { seed: 3, initialDinos: 0, view: { w: 600, h: 1000 } });
    g.player.vx = 0;
    g.player.vy = -300; // driving up the screen
    const d = spawnDino(g, "raptor", "block");
    expect(d.y).toBeLessThan(g.player.y - 500); // ahead, beyond the visible half-height
  });
});
