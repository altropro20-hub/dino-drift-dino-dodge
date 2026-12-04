import { describe, expect, it } from "vitest";

import { MAPS, VEHICLES } from "@/game/config";
import { createGame } from "@/game/engine";
import {
  DEFAULT_GARAGE,
  buyMap,
  buyVehicle,
  normalizeGarage,
  selectMap,
  selectVehicle,
} from "@/game/shop";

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
  it("you start owning only the free blue car and jungle", () => {
    expect(DEFAULT_GARAGE).toEqual({
      owned: ["car"],
      selected: "car",
      ownedMaps: ["jungle"],
      selectedMap: "jungle",
    });
  });

  it("buying the 120-coin truck spends 120 and selects its snow world", () => {
    const r = buyVehicle(140, DEFAULT_GARAGE, "truck");
    expect(r).toEqual({
      ok: true,
      coins: 20,
      garage: {
        owned: ["car", "truck"],
        selected: "truck",
        ownedMaps: ["jungle", "snow"],
        selectedMap: "snow",
      },
    });
  });

  it("you can't buy without enough coins", () => {
    expect(buyVehicle(59, DEFAULT_GARAGE, "bike")).toEqual({ ok: false, reason: "not-enough" });
  });

  it("you can't buy the same vehicle twice", () => {
    const owned = normalizeGarage({ owned: ["car", "bike"], selected: "car" });
    expect(buyVehicle(500, owned, "bike")).toEqual({ ok: false, reason: "owned" });
  });

  it("you can only switch to vehicles you own", () => {
    expect(selectVehicle(DEFAULT_GARAGE, "jet").selected).toBe("car");
    const owned = normalizeGarage({ owned: ["car", "jet"], selected: "car" });
    expect(selectVehicle(owned, "jet")).toMatchObject({ selected: "jet", selectedMap: "sky" });
  });

  it("bad saved data falls back to the blue car and jungle", () => {
    expect(normalizeGarage({ owned: ["ufo"], selected: "ufo" })).toEqual(DEFAULT_GARAGE);
    expect(normalizeGarage(null)).toEqual(DEFAULT_GARAGE);
  });
});

describe("map shop", () => {
  it.each([
    ["crystal", 280],
    ["enchanted", 320],
    ["ruins", 360],
    ["mushroom", 400],
  ] as const)("%s costs %i, saves ownership and starts a playable world", (id, price) => {
    expect(MAPS[id].price).toBe(price);
    expect(buyMap(price - 1, DEFAULT_GARAGE, id)).toEqual({ ok: false, reason: "not-enough" });
    const result = buyMap(price + 10, DEFAULT_GARAGE, id);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.coins).toBe(10);
    const saved = normalizeGarage(JSON.parse(JSON.stringify(result.garage)));
    expect(saved.ownedMaps).toContain(id);
    expect(saved.selectedMap).toBe(id);
    expect(buyMap(1000, saved, id)).toEqual({ ok: false, reason: "owned" });
    expect(selectMap(saved, id).selectedMap).toBe(id);
    expect(createGame("normal", 1, { theme: saved.selectedMap }).theme).toBe(id);
  });
  it("the four extra maps cost 90, 140, 180 and 240 coins", () => {
    expect(MAPS.moon.price).toBe(90);
    expect(MAPS.dragon.price).toBe(140);
    expect(MAPS.candy.price).toBe(180);
    expect(MAPS.neon.price).toBe(240);
  });

  it("buying Moon Base spends 90 coins and selects it", () => {
    expect(buyMap(140, DEFAULT_GARAGE, "moon")).toEqual({
      ok: true,
      coins: 50,
      garage: {
        owned: ["car"],
        selected: "car",
        ownedMaps: ["jungle", "moon"],
        selectedMap: "moon",
      },
    });
  });

  it("you cannot buy a map without enough coins", () => {
    expect(buyMap(89, DEFAULT_GARAGE, "moon")).toEqual({ ok: false, reason: "not-enough" });
  });

  it("you can only use an owned map", () => {
    expect(selectMap(DEFAULT_GARAGE, "moon").selectedMap).toBe("jungle");
    const owned = normalizeGarage({ ownedMaps: ["jungle", "moon"], selectedMap: "moon" });
    expect(selectMap(owned, "jungle").selectedMap).toBe("jungle");
  });

  it("a selected map applies to any vehicle without changing its chasers", () => {
    const g = createGame("normal", 1, { vehicle: "jet", theme: "moon" });
    expect(g.theme).toBe("moon");
    expect(g.chaserId).toBe("missile");
  });

  it("old saved vehicles unlock their original worlds and unknown maps are dropped", () => {
    expect(
      normalizeGarage({
        owned: ["car", "tank"],
        selected: "tank",
        ownedMaps: ["moon", "unknown"],
        selectedMap: "moon",
      }),
    ).toEqual({
      owned: ["car", "tank"],
      selected: "tank",
      ownedMaps: ["jungle", "mud", "moon"],
      selectedMap: "moon",
    });
  });
});
