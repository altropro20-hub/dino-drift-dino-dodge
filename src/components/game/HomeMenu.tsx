import { Link } from "@tanstack/react-router";
import {
  Coins,
  Maximize,
  Users,
  Minus,
  Play,
  Plus,
  ShoppingCart,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { playMenuSound, setMuted } from "@/game/sound";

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
  const withSound = (action: () => void, sound: "select" | "start" = "select") => {
    setMuted(muted);
    playMenuSound(sound);
    action();
  };

  return (
    <div data-ui className="home-menu">
      <div className="mx-auto flex min-h-full w-full max-w-5xl flex-col px-4 pb-6 md:px-6 2xl:max-w-6xl">
        <div className="safe-top flex items-center justify-between">
          <span
            className="flex items-center gap-2 px-1 text-2xl md:text-3xl"
            aria-label={`${coins} coins saved`}
          >
            <Coins className="h-7 w-7 text-primary md:h-8 md:w-8" strokeWidth={1.75} />
            {coins}
          </span>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              type="button"
              onClick={() => {
                if (document.fullscreenElement) void document.exitFullscreen();
                else void document.documentElement.requestFullscreen?.().catch(() => {});
              }}
              className="hidden h-11 w-11 items-center justify-center rounded-full transition-colors hover:bg-accent md:inline-flex"
              aria-label="Toggle full screen"
            >
              <Maximize className="h-6 w-6" strokeWidth={1.5} />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              type="button"
              onClick={() => {
                props.onToggleMute();
                setMuted(!muted);
                if (muted) playMenuSound();
              }}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full transition-colors hover:bg-accent"
              aria-label={muted ? "Unmute" : "Mute"}
            >
              {muted ? (
                <VolumeX className="h-7 w-7" strokeWidth={1.5} />
              ) : (
                <Volume2 className="h-7 w-7" strokeWidth={1.5} />
              )}
            </Button>
          </div>
        </div>

        <h1 className="home-title mt-4 px-1 text-7xl font-extrabold leading-none tracking-tight md:mt-4 md:px-4 md:text-[5rem]">
          DRIFT
        </h1>

        <RaceInviteAlert />

        <div className="home-card mt-3 md:-mt-2">
          {/* Hero: the ride you are using */}
          <div className="home-hero h-[23rem] md:h-[18rem]" data-theme={theme}>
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
              <Button
                asChild
                variant="menu"
                className="h-auto w-full min-w-0 gap-1.5 px-2 text-xs sm:text-sm md:w-auto md:px-5 md:text-lg"
              >
                <Link to="/race" onClick={() => withSound(() => {})}>
                  <Users className="h-5 w-5 shrink-0 md:h-6 md:w-6" strokeWidth={1.5} />
                  RACE FRIENDS
                </Link>
              </Button>
              <Button
                variant="menu"
                type="button"
                className="h-auto w-full min-w-0 gap-1.5 px-2 text-xs sm:text-sm md:w-auto md:px-5 md:text-lg"
                onClick={() => withSound(props.onShop)}
              >
                <ShoppingCart className="h-5 w-5 shrink-0 md:h-6 md:w-6" strokeWidth={1.5} />
                SHOP
              </Button>
            </div>
          </div>

          {/* Controls */}
          <div className="home-bar space-y-4 p-4 md:space-y-4 md:p-4">
            <div className="space-y-2">
              <p id="difficulty-label" className="home-label">
                Difficulty
              </p>
              <div
                className="home-field grid grid-cols-3"
                role="group"
                aria-labelledby="difficulty-label"
              >
                {DIFFICULTY_ORDER.map((d) => (
                  <Button
                    variant="menuTab"
                    key={d}
                    type="button"
                    className="h-auto min-h-20 min-w-0 whitespace-normal px-1.5 py-3 md:min-h-20 md:px-3"
                    data-active={difficulty === d}
                    aria-pressed={difficulty === d}
                    onClick={() => withSound(() => props.onDifficulty(d))}
                  >
                    <span className="flex min-w-0 flex-col items-center gap-1">
                      <span className="text-lg font-semibold md:text-xl">
                        {DIFFICULTIES[d].label}
                      </span>
                      <span className="text-xs font-normal leading-snug opacity-80 md:text-sm">
                        {blurb(d)}
                      </span>
                    </span>
                  </Button>
                ))}
              </div>
            </div>

            <Button
              variant="menuPlay"
              type="button"
              className="h-14 w-full rounded-lg text-2xl font-semibold [&_svg]:size-6 md:h-14"
              onClick={() => withSound(props.onPlay, "start")}
            >
              PLAY <Play className="h-6 w-6 fill-current" />
            </Button>

            <div className="space-y-2">
              <p className="home-label">Level</p>
              <div className="home-field flex min-h-16 items-center justify-between gap-3 p-2 pl-4 md:min-h-14 md:pl-5">
                <div className="min-w-0">
                  <p className="text-xl font-semibold leading-tight md:text-2xl">Level {level}</p>
                  <p className="home-level-status mt-0.5 text-xs leading-snug md:text-sm">
                    {unlocked > 1 ? `Unlocked up to ${unlocked}` : "1 unlocked"}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <Button
                    variant="menuStep"
                    size="icon"
                    className="h-11 w-11 [&_svg]:size-5"
                    type="button"
                    onClick={() => withSound(() => props.onLevel(Math.max(1, level - 1)))}
                    disabled={level <= 1}
                    aria-label="Previous level"
                  >
                    <Minus className="h-5 w-5" />
                  </Button>
                  <Button
                    variant="menuStep"
                    size="icon"
                    className="h-11 w-11 [&_svg]:size-5"
                    type="button"
                    onClick={() => withSound(() => props.onLevel(Math.min(unlocked, level + 1)))}
                    disabled={level >= unlocked}
                    aria-label="Next level"
                  >
                    <Plus className="h-5 w-5" />
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <ul className="home-hint mt-auto flex flex-col gap-1.5 pt-6 text-center text-sm md:flex-row md:flex-wrap md:justify-center md:gap-x-8 md:pt-4 md:text-sm">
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
