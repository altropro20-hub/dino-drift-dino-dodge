import { describe, expect, it } from "vitest";
import { CAR } from "@/game/config";
import { aiRaceInput, CHECKPOINTS, clampLaps, generateTrack, startRacer, stepRacer, updateProgress } from "@/game/race";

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
