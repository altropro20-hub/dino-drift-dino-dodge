import { describe, expect, it } from "vitest";

import { DIFFICULTIES, getLevelSettings } from "@/game/config";
import { NO_INPUT, createGame, spawnDino, step, type Dino, type GameState } from "@/game/engine";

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
    placeDino(g, 2000, 0, 300);
    placeDino(g, 2030, 0, -300);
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
    placeDino(g, 2000, 0, 300);
    placeDino(g, 2030, 0, -300);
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
