import { VEHICLES, VEHICLE_ORDER, type VehicleId } from "./config";

export interface Garage {
  owned: VehicleId[];
  selected: VehicleId;
}

export const DEFAULT_GARAGE: Garage = { owned: ["car"], selected: "car" };

export type BuyResult =
  | { ok: true; coins: number; garage: Garage }
  | { ok: false; reason: "owned" | "not-enough" };

/** Buying spends the coins and switches you straight into the new vehicle. */
export function buyVehicle(coins: number, garage: Garage, id: VehicleId): BuyResult {
  if (garage.owned.includes(id)) return { ok: false, reason: "owned" };
  const price = VEHICLES[id].price;
  if (coins < price) return { ok: false, reason: "not-enough" };
  return {
    ok: true,
    coins: coins - price,
    garage: { owned: [...garage.owned, id], selected: id },
  };
}

export function selectVehicle(garage: Garage, id: VehicleId): Garage {
  return garage.owned.includes(id) ? { ...garage, selected: id } : garage;
}

/** Clean up whatever was saved (unknown ids dropped, the free car always owned). */
export function normalizeGarage(raw: unknown): Garage {
  const r = (raw ?? {}) as Partial<Garage>;
  const owned = new Set<VehicleId>(["car"]);
  if (Array.isArray(r.owned)) {
    for (const id of r.owned) if (VEHICLE_ORDER.includes(id as VehicleId)) owned.add(id as VehicleId);
  }
  const list = VEHICLE_ORDER.filter((id) => owned.has(id));
  const selected = r.selected && owned.has(r.selected) ? r.selected : "car";
  return { owned: list, selected };
}
