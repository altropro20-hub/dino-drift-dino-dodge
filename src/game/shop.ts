import {
  MAPS,
  THEME_ORDER,
  VEHICLES,
  VEHICLE_ORDER,
  type ThemeId,
  type VehicleId,
} from "./config";

export interface Garage {
  owned: VehicleId[];
  selected: VehicleId;
  ownedMaps: ThemeId[];
  selectedMap: ThemeId;
}

export const DEFAULT_GARAGE: Garage = {
  owned: ["car"],
  selected: "car",
  ownedMaps: ["jungle"],
  selectedMap: "jungle",
};

export type BuyResult =
  | { ok: true; coins: number; garage: Garage }
  | { ok: false; reason: "owned" | "not-enough" };

/** Buying spends the coins and switches you straight into the new vehicle and its world. */
export function buyVehicle(coins: number, garage: Garage, id: VehicleId): BuyResult {
  if (garage.owned.includes(id)) return { ok: false, reason: "owned" };
  const price = VEHICLES[id].price;
  if (coins < price) return { ok: false, reason: "not-enough" };
  const theme = VEHICLES[id].theme;
  return {
    ok: true,
    coins: coins - price,
    garage: {
      owned: [...garage.owned, id],
      selected: id,
      ownedMaps: garage.ownedMaps.includes(theme)
        ? garage.ownedMaps
        : [...garage.ownedMaps, theme],
      selectedMap: theme,
    },
  };
}

export function selectVehicle(garage: Garage, id: VehicleId): Garage {
  return garage.owned.includes(id)
    ? { ...garage, selected: id, selectedMap: VEHICLES[id].theme }
    : garage;
}

/** Standalone maps use the current vehicle and its usual chasers. */
export function buyMap(coins: number, garage: Garage, id: ThemeId): BuyResult {
  if (garage.ownedMaps.includes(id)) return { ok: false, reason: "owned" };
  const price = MAPS[id].price;
  if (coins < price) return { ok: false, reason: "not-enough" };
  return {
    ok: true,
    coins: coins - price,
    garage: {
      ...garage,
      ownedMaps: [...garage.ownedMaps, id],
      selectedMap: id,
    },
  };
}

export function selectMap(garage: Garage, id: ThemeId): Garage {
  return garage.ownedMaps.includes(id) ? { ...garage, selectedMap: id } : garage;
}

/** Clean up saved data, unlock vehicle worlds, and keep the free car and jungle. */
export function normalizeGarage(raw: unknown): Garage {
  const r = (raw ?? {}) as Partial<Garage>;
  const owned = new Set<VehicleId>(["car"]);
  if (Array.isArray(r.owned)) {
    for (const id of r.owned) if (VEHICLE_ORDER.includes(id as VehicleId)) owned.add(id as VehicleId);
  }
  const list = VEHICLE_ORDER.filter((id) => owned.has(id));
  const selected = r.selected && owned.has(r.selected) ? r.selected : "car";

  const ownedMaps = new Set<ThemeId>(["jungle"]);
  for (const id of owned) ownedMaps.add(VEHICLES[id].theme);
  if (Array.isArray(r.ownedMaps)) {
    for (const id of r.ownedMaps) if (THEME_ORDER.includes(id as ThemeId)) ownedMaps.add(id as ThemeId);
  }
  const maps = THEME_ORDER.filter((id) => ownedMaps.has(id));
  const selectedMap =
    r.selectedMap && ownedMaps.has(r.selectedMap) ? r.selectedMap : VEHICLES[selected].theme;
  return { owned: list, selected, ownedMaps: maps, selectedMap };
}
