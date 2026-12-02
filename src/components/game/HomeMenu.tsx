import { Link } from "@tanstack/react-router";
import { Coins, Users, Minus, Play, Plus, ShoppingCart, Volume2, VolumeX } from "lucide-react";

import {
  CHASERS,
  DIFFICULTIES,
  DIFFICULTY_ORDER,
  MAPS,
  VEHICLES,
  type Difficulty,
  type ThemeId,
  type VehicleId,
} from "@/game/config";

import { SpriteIcon } from "./SpriteIcon";
import { RaceInviteAlert } from "./RaceInviteAlert";

interface HomeMenuProps {
  coins: number;
  muted: boolean;
  onToggleMute: () => void;
  vehicle: VehicleId;
  theme: ThemeId;
  difficulty: Difficulty;
  onDifficulty: (d: Difficulty) => void;
  level: number;
  unlocked: number;
  onLevel: (l: number) => void;
  onPlay: () => void;
  onShop: () => void;
}

/** Wavy "topographic" line bundles in the corners of the hero card. */
function contourPaths() {
  const groups = [
    { x0: -40, y0: 40, len: 420, tilt: 0.55, amp: 14 },
    { x0: 620, y0: -10, len: 420, tilt: -0.35, amp: 16 },
    { x0: -60, y0: 300, len: 380, tilt: 0.25, amp: 12 },
    { x0: 640, y0: 330, len: 420, tilt: -0.45, amp: 14 },
  ];
  const paths: string[] = [];
  groups.forEach((g, gi) => {
    for (let i = 0; i < 9; i++) {
      const pts: string[] = [];
      for (let s = 0; s <= 24; s++) {
        const x = g.x0 + (s / 24) * g.len;
        const y = g.y0 + i * 11 + (x - g.x0) * g.tilt + Math.sin(s * 0.55 + i * 0.35 + gi) * g.amp;
        pts.push(`${s === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`);
      }
      paths.push(pts.join(" "));
    }
  });
  return paths;
}
const CONTOURS = contourPaths();

export function HomeMenu(props: HomeMenuProps) {
  const { coins, muted, vehicle, theme, difficulty, level, unlocked } = props;
  const ride = VEHICLES[vehicle];
  const chaser = CHASERS[ride.chaser];
  const blurb = (d: Difficulty) => DIFFICULTIES[d].blurb.replace("hunters", chaser.name);

  return (
    <div data-ui className="home-menu">
      <div className="mx-auto flex min-h-full w-full max-w-5xl flex-col px-4 pb-6 md:px-6">
        <div className="safe-top flex items-center justify-between">
          <span
            className="flex items-center gap-2 px-1 text-2xl md:text-3xl"
            aria-label={`${coins} coins saved`}
          >
            <Coins className="h-7 w-7 text-primary md:h-8 md:w-8" strokeWidth={1.75} />
            {coins}
          </span>
          <button
            type="button"
            onClick={props.onToggleMute}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full transition-colors hover:bg-accent"
            aria-label={muted ? "Unmute" : "Mute"}
          >
            {muted ? (
              <VolumeX className="h-7 w-7" strokeWidth={1.5} />
            ) : (
              <Volume2 className="h-7 w-7" strokeWidth={1.5} />
            )}
          </button>
        </div>

        <h1 className="mt-4 px-1 text-7xl font-extrabold leading-none tracking-tight md:mt-8 md:px-4 md:text-[6.5rem]">
          DRIFT
        </h1>

        <RaceInviteAlert />

        <div className="home-card mt-3 md:-mt-2">
          {/* Hero: the ride you are using */}
          <div className="home-hero h-[23rem] md:h-[21rem]" data-theme={theme}>
            <svg
              className="home-lines absolute inset-0 h-full w-full"
              viewBox="0 0 1000 400"
              preserveAspectRatio="xMidYMid slice"
              aria-hidden="true"
            >
              {CONTOURS.map((d, i) => (
                <path key={i} d={d} fill="none" stroke="currentColor" strokeWidth={1.2} />
              ))}
            </svg>

            <p className="absolute left-5 top-4 text-lg md:text-xl">
              Slide, dodge &amp; make them clash.
            </p>

            <div className="absolute left-1/2 top-[46%] -translate-x-1/2 -translate-y-1/2 md:top-1/2 md:-ml-[60px]">
              <div className="home-wake" />
              <SpriteIcon
                vehicle={vehicle}
                size={230}
                label={ride.name}
                className="home-ride-icon relative"
              />
            </div>

            {/* Desktop: label beside the ride with a leader line */}
            <div className="absolute left-1/2 top-1/2 hidden -translate-y-1/2 items-center gap-3 pl-[70px] md:flex">
              <span className="h-px w-12 bg-current opacity-70" />
              <div>
                <p className="home-label">Your ride:</p>
                <p className="text-xl">
                  {ride.name} — Chased by {chaser.name}
                </p>
                <p className="text-sm text-[var(--menu-muted)]">World: {MAPS[theme].name}</p>
              </div>
            </div>

            {/* Phone: label under the ride */}
            <div className="absolute bottom-[5.5rem] left-5 right-5 md:hidden">
              <p className="home-label text-xs">Your ride:</p>
              <p className="text-lg leading-tight">{ride.name}</p>
              <p className="text-sm text-[var(--menu-muted)]">
                Chased by {chaser.name} · World: {MAPS[theme].name}
              </p>
            </div>

            <div className="absolute inset-x-4 bottom-4 grid grid-cols-2 gap-2 md:bottom-6 md:flex md:justify-between">
              <Link
                to="/race"
                className="home-outline-btn w-full min-w-0 gap-1.5 px-2 text-xs sm:text-sm md:w-auto md:px-5 md:text-lg"
              >
                <Users className="h-5 w-5 shrink-0 md:h-6 md:w-6" strokeWidth={1.5} />
                RACE FRIENDS
              </Link>
              <button
                type="button"
                className="home-outline-btn w-full min-w-0 gap-1.5 px-2 text-xs sm:text-sm md:w-auto md:px-5 md:text-lg"
                onClick={props.onShop}
              >
                <ShoppingCart className="h-5 w-5 shrink-0 md:h-6 md:w-6" strokeWidth={1.5} />
                SHOP
              </button>
            </div>
          </div>

          {/* Controls */}
          <div className="home-bar space-y-4 p-4 md:p-5">
            <div className="grid gap-2 md:grid-cols-[7.5rem_minmax(0,1fr)] md:items-center md:gap-4">
              <p className="home-label">Difficulty</p>
              <div className="home-field grid grid-cols-3">
                {DIFFICULTY_ORDER.map((d) => (
                  <button
                    key={d}
                    type="button"
                    className="home-tab"
                    data-active={difficulty === d}
                    onClick={() => props.onDifficulty(d)}
                  >
                    <span className="hidden text-lg md:inline">
                      {DIFFICULTIES[d].label} - {blurb(d)}
                    </span>
                    <span className="flex flex-col items-center md:hidden">
                      <span className="text-lg font-medium">{DIFFICULTIES[d].label}</span>
                      <span className="text-[11px] leading-tight opacity-80">{blurb(d)}</span>
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-2 md:grid-cols-[7.5rem_minmax(0,1fr)_minmax(0,1fr)] md:items-center md:gap-4">
              <p className="home-label">Level</p>
              <div className="home-field flex items-center justify-between gap-2 py-1.5 pl-5 pr-1.5 md:pl-9">
                <span className="min-w-0 truncate text-lg md:text-xl">
                  {level} /{" "}
                  {unlocked > 1 ? `Unlocked up to ${unlocked}` : "Clear a level to unlock more"}
                </span>
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    className="home-step"
                    onClick={() => props.onLevel(Math.max(1, level - 1))}
                    disabled={level <= 1}
                    aria-label="Previous level"
                  >
                    <Minus className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    className="home-step"
                    onClick={() => props.onLevel(Math.min(unlocked, level + 1))}
                    disabled={level >= unlocked}
                    aria-label="Next level"
                  >
                    <Plus className="h-5 w-5" />
                  </button>
                </div>
              </div>
              <button
                type="button"
                className="home-play mt-2 h-14 w-full md:mt-0"
                onClick={props.onPlay}
              >
                PLAY <Play className="h-6 w-6 fill-current" />
              </button>
            </div>
          </div>
        </div>

        <ul className="home-hint mt-auto flex flex-col gap-1.5 pt-6 text-center text-sm md:flex-row md:flex-wrap md:justify-center md:gap-x-8 md:text-base">
          <li>Drag anywhere (or ← →) to steer</li>
          <li>Hold DRIFT (or Space) to slide around corners</li>
          <li>Hunters sneak in from the corners — trick them into each other!</li>
          <li>Find the gun, hold FIRE (or F) and grab bullet boxes</li>
          <li>Hard: some {chaser.name} cut you off from the front</li>
        </ul>
      </div>
    </div>
  );
}
