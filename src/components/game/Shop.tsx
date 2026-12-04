import {
  Candy,
  Check,
  ChevronLeft,
  Coins,
  Flame,
  Gem,
  Landmark,
  Leaf,
  Lock,
  Moon,
  Sprout,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";

import {
  CHASERS,
  MAPS,
  SHOP_MAP_ORDER,
  VEHICLES,
  VEHICLE_ORDER,
  type ThemeId,
  type VehicleId,
} from "@/game/config";
import type { Garage } from "@/game/shop";

import { SpriteIcon } from "./SpriteIcon";

interface ShopProps {
  coins: number;
  garage: Garage;
  onBuy: (id: VehicleId) => void;
  onSelect: (id: VehicleId) => void;
  onBuyMap: (id: ThemeId) => void;
  onSelectMap: (id: ThemeId) => void;
  onBack: () => void;
}

const MAP_ICONS = {
  moon: Moon,
  dragon: Flame,
  candy: Candy,
  neon: Sparkles,
  crystal: Gem,
  enchanted: Leaf,
  ruins: Landmark,
  mushroom: Sprout,
};

export function Shop({ coins, garage, onBuy, onSelect, onBuyMap, onSelectMap, onBack }: ShopProps) {
  return (
    <div data-ui className="overlay items-start">
      <div className="flex w-full max-w-md flex-col gap-4 pb-8">
        <div className="safe-top flex items-center justify-between gap-3">
          <button type="button" className="icon-btn" onClick={onBack} aria-label="Back to menu">
            <ChevronLeft className="h-6 w-6" />
          </button>
          <h2 className="game-title text-5xl">SHOP</h2>
          <span
            className="hud-pill flex items-center gap-1.5 px-3 py-1"
            aria-label={`${coins} coins`}
          >
            <Coins className="h-5 w-5 text-primary drop-shadow-ink" strokeWidth={2.5} />
            <span className="game-label text-xl">{coins}</span>
          </span>
        </div>
        <p className="game-label -mt-1 text-center text-base">
          Each ride brings its own hunters and unlocks its own world.
        </p>

        <h3 className="game-label text-xl">VEHICLES</h3>
        <ul className="flex flex-col gap-3">
          {VEHICLE_ORDER.map((id) => {
            const v = VEHICLES[id];
            const ch = CHASERS[v.chaser];
            const owned = garage.owned.includes(id);
            const selected = garage.selected === id;
            const short = v.price - coins;
            return (
              <li key={id} className="shop-card" data-selected={selected}>
                <SpriteIcon vehicle={id} size={72} label={v.name} className="shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="font-display text-xl italic leading-tight">{v.name}</p>
                  <p className="text-xs leading-snug opacity-85">{v.blurb}</p>
                  <p className="mt-1 flex items-center gap-1 text-xs opacity-90">
                    <SpriteIcon chaser={v.chaser} size={22} label={ch.name} />
                    Chased by {ch.name} · {MAPS[v.theme].name}
                  </p>
                </div>
                {selected ? (
                  <span className="shop-tag" aria-label="Selected">
                    <Check className="h-4 w-4" strokeWidth={3} /> IN USE
                  </span>
                ) : owned ? (
                  <button
                    type="button"
                    className="shop-btn shop-btn-use"
                    onClick={() => onSelect(id)}
                  >
                    USE
                  </button>
                ) : (
                  <button
                    type="button"
                    className="shop-btn shop-btn-buy"
                    disabled={short > 0}
                    onClick={() => onBuy(id)}
                    aria-label={
                      short > 0
                        ? `${v.name}: need ${short} more coins`
                        : `Buy ${v.name} for ${v.price} coins`
                    }
                  >
                    {short > 0 ? (
                      <Lock className="h-4 w-4" />
                    ) : (
                      <Coins className="h-4 w-4" strokeWidth={2.5} />
                    )}
                    {v.price}
                  </button>
                )}
              </li>
            );
          })}
        </ul>

        <div className="mt-3">
          <h3 className="game-label text-xl">MAPS</h3>
          <p className="text-sm opacity-85">
            Unlock a world, then use it with any vehicle you own.
          </p>
        </div>
        <ul className="grid grid-cols-2 gap-3">
          {SHOP_MAP_ORDER.map((id) => {
            const map = MAPS[id];
            const Icon = MAP_ICONS[id];
            const owned = garage.ownedMaps.includes(id);
            const selected = garage.selectedMap === id;
            const short = map.price - coins;
            return (
              <li key={id} className="map-card" data-selected={selected}>
                <div className="map-art" data-theme={id} aria-hidden="true">
                  <Icon className="h-10 w-10" strokeWidth={1.6} />
                </div>
                <div className="min-w-0 p-3 pt-2">
                  <p className="font-display text-xl italic leading-tight">{map.name}</p>
                  <p className="mt-0.5 min-h-8 text-xs leading-snug opacity-85">{map.blurb}</p>
                  <div className="mt-2 flex justify-end">
                    {selected ? (
                      <span className="shop-tag" aria-label={`${map.name} selected`}>
                        <Check className="h-4 w-4" strokeWidth={3} /> IN USE
                      </span>
                    ) : owned ? (
                      <Button
                        variant="ghost"
                        type="button"
                        className="shop-btn shop-btn-use"
                        onClick={() => onSelectMap(id)}
                        aria-label={`Use ${map.name}`}
                      >
                        USE
                      </Button>
                    ) : (
                      <Button
                        variant="ghost"
                        type="button"
                        className="shop-btn shop-btn-buy"
                        disabled={short > 0}
                        onClick={() => onBuyMap(id)}
                        aria-label={
                          short > 0
                            ? `${map.name}: need ${short} more coins`
                            : `Buy ${map.name} for ${map.price} coins`
                        }
                      >
                        {short > 0 ? (
                          <Lock className="h-4 w-4" />
                        ) : (
                          <Coins className="h-4 w-4" strokeWidth={2.5} />
                        )}
                        {map.price}
                      </Button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
        <p className="game-label text-center text-sm opacity-90">
          Collect coins in any level to unlock more rides and worlds.
        </p>
      </div>
    </div>
  );
}
