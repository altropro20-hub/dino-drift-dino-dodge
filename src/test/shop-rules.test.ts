import { describe, expect, it } from "vitest";

import { VEHICLES } from "@/game/config";
import { createGame } from "@/game/engine";
import { DEFAULT_GARAGE, buyVehicle, normalizeGarage, selectVehicle } from "@/game/shop";

describe("vehicle line-up", () => {
  it.each([
    ["car", 0, "dino", "jungle"],
    ["bike", 60, "bull", "desert"],
    ["truck", 120, "yeti", "snow"],
    ["tank", 195, "drone", "mud"],
    ["boat", 285, "shark", "ocean"],
    ["jet", 390, "missile", "sky"],
  ] as const)("%s costs %i, is chased by %s in the %s", (id, price, chaser, theme) => {
    expect(VEHICLES[id].price).toBe(price);
    expect(VEHICLES[id].chaser).toBe(chaser);
    expect(VEHICLES[id].theme).toBe(theme);
  });

  it("a game started with the tank is hunted by drones", () => {
    const g = createGame("normal", 1, { seed: 1, vehicle: "tank" });
    expect(g.chaserId).toBe("drone");
  });
});

describe("shop", () => {
  it("you start owning only the free blue car", () => {
    expect(DEFAULT_GARAGE).toEqual({ owned: ["car"], selected: "car" });
  });

  it("buying spends the price and switches to the new vehicle", () => {
    const r = buyVehicle(140, DEFAULT_GARAGE, "truck");
    expect(r).toEqual({ ok: true, coins: 20, garage: { owned: ["car", "truck"], selected: "truck" } });
  });

  it("you can't buy without enough coins", () => {
    expect(buyVehicle(59, DEFAULT_GARAGE, "bike")).toEqual({ ok: false, reason: "not-enough" });
  });

  it("you can't buy the same vehicle twice", () => {
    const owned = { owned: ["car", "bike"] as const, selected: "car" as const };
    expect(buyVehicle(500, { owned: [...owned.owned], selected: owned.selected }, "bike")).toEqual({
      ok: false,
      reason: "owned",
    });
  });

  it("you can only switch to vehicles you own", () => {
    expect(selectVehicle(DEFAULT_GARAGE, "jet").selected).toBe("car");
    expect(selectVehicle({ owned: ["car", "jet"], selected: "car" }, "jet").selected).toBe("jet");
  });

  it("bad saved data falls back to the blue car", () => {
    expect(normalizeGarage({ owned: ["ufo"], selected: "ufo" })).toEqual(DEFAULT_GARAGE);
    expect(normalizeGarage(null)).toEqual(DEFAULT_GARAGE);
  });
});
