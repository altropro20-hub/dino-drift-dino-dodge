import { describe, expect, it } from "vitest";
import { CAR, VEHICLES, VEHICLE_ORDER } from "@/game/config";
import { aiRaceInput, CHECKPOINTS, clampLaps, generateTrack, nearestIndex, startRacer, stepRacer, updateProgress, type Track } from "@/game/race";

describe("race track", () => {
  it("same seed gives both players the same track", () => {
    expect(generateTrack(77)).toEqual(generateTrack(77));
  });
  it("track has obstacles", () => {
    expect(generateTrack(5).obstacles.length).toBeGreaterThan(5);
  });
  it("laps can be set from 1 to 10", () => {
    expect(clampLaps(0)).toBe(1);
    expect(clampLaps(4)).toBe(4);
    expect(clampLaps(25)).toBe(10);
  });
});

describe("laps", () => {
  const total = 224;
  it("a lap counts only after passing every checkpoint in order", () => {
    const r = startRacer(generateTrack(1), 0);
    updateProgress(r, 0, total, 2); // start line without checkpoints: nothing
    expect(r.lap).toBe(0);
    for (let c = 1; c < CHECKPOINTS; c++) updateProgress(r, (c * total) / CHECKPOINTS, total, 2);
    updateProgress(r, 0, total, 2);
    expect(r.lap).toBe(1);
    expect(r.finished).toBe(false);
  });
  it("finishing the chosen number of laps ends the race", () => {
    const r = startRacer(generateTrack(1), 0);
    for (let l = 0; l < 2; l++) {
      for (let c = 1; c < CHECKPOINTS; c++) updateProgress(r, (c * total) / CHECKPOINTS, total, 2);
      updateProgress(r, 0, total, 2);
    }
    expect(r.finished).toBe(true);
  });
});

describe("obstacles", () => {
  it("hitting an obstacle slows the car", () => {
    const t = generateTrack(3);
    const o = t.obstacles[0]!;
    const r = startRacer(t, 0);
    r.x = o.x - o.r - CAR.radius + 2; r.y = o.y; r.vx = 400; r.vy = 0; r.angle = 0;
    const res = stepRacer(r, t, CAR, { steer: 0, targetAngle: null, throttle: 0, handbrake: false }, 1 / 60, 3);
    expect(res.hit).toBe(true);
    expect(Math.hypot(r.vx, r.vy)).toBeLessThan(400);
  });
});

describe("AI opponent", () => {
  it("Easy AI drives slower than Hard AI", () => {
    const t = generateTrack(9);
    const r = startRacer(t, 1);
    expect(aiRaceInput(r, t, "easy", 1).throttle).toBeLessThan(aiRaceInput(r, t, "hard", 1).throttle);
  });

  it("AI follows checkpoints and completes a lap without a second player", () => {
    const t = generateTrack(9);
    const r = startRacer(t, 1);
    for (let frame = 0; frame < 60 * 120 && !r.finished; frame++) {
      stepRacer(r, t, CAR, aiRaceInput(r, t, "normal", frame / 60), 1 / 60, 1);
    }
    expect(r.lap).toBe(1);
    expect(r.finished).toBe(true);
  });
});

describe("solid road barriers", () => {
  const input = { steer: 0, targetAngle: null, throttle: 1, handbrake: false };
  const straight: Track = {
    pts: [{ x: 0, y: 0 }, { x: 1000, y: 0 }, { x: 1000, y: 1000 }, { x: 0, y: 1000 }],
    obstacles: [], width: 210,
  };

  it("both road edges stop every vehicle while allowing it to slide along the barrier", () => {
    for (const id of VEHICLE_ORDER) for (const side of [-1, 1]) {
      const stats = VEHICLES[id].stats;
      const r = startRacer(straight, 0);
      r.x = 500; r.y = side * (105 - stats.radius - 1);
      r.vx = 200; r.vy = side * 500; r.angle = side * Math.PI / 4;
      const result = stepRacer(r, straight, stats, input, 1 / 30, 1);
      expect(result.hit).toBe(true);
      expect(Math.abs(r.y)).toBeLessThanOrEqual(105 - stats.radius + 1e-8);
      expect(r.vy * side).toBeLessThanOrEqual(0);
      expect(r.vx).toBeGreaterThan(0);
    }
  });

  it("cars stay inside curved roads during sustained driving into a barrier", () => {
    const track = generateTrack(77);
    track.obstacles = [];
    const r = startRacer(track, 0);
    let collisions = 0;
    for (let frame = 0; frame < 600; frame++) {
      if (stepRacer(r, track, CAR, input, 1 / 30, 10).hit) collisions++;
      expect(nearestIndex(track, r.x, r.y).dist).toBeLessThanOrEqual(track.width / 2 - CAR.radius + 1e-7);
    }
    expect(collisions).toBeGreaterThan(0);
  });
});

describe("less frustrating racing", () => {
  it("bumping an obstacle keeps most of your speed", async () => {
    const { OBSTACLE_KEEP } = await import("@/game/race");
    expect(OBSTACLE_KEEP).toBeGreaterThanOrEqual(0.75);
  });
  it("drifting then releasing gives a speed boost", () => {
    const t = generateTrack(3); t.obstacles = [];
    const r = startRacer(t, 0); r.vx = Math.cos(r.angle) * 300; r.vy = Math.sin(r.angle) * 300;
    for (let i = 0; i < 40; i++) stepRacer(r, t, CAR, { steer: 0, targetAngle: null, throttle: 1, handbrake: true }, 1 / 60, 3);
    stepRacer(r, t, CAR, { steer: 0, targetAngle: null, throttle: 1, handbrake: false }, 1 / 60, 3);
    expect(r.boost).toBeGreaterThan(0);
  });
  it("trailing car gets a catch-up boost, leading AI eases off", async () => {
    const { catchUpFactor } = await import("@/game/race");
    expect(catchUpFactor(0, 100, 224, false)).toBeGreaterThan(1);
    expect(catchUpFactor(100, 0, 224, true)).toBeLessThan(1);
    expect(catchUpFactor(100, 0, 224, false)).toBe(1);
  });
});
