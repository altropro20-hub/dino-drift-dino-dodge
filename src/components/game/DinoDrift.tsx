import { useCallback, useEffect, useRef, useState } from "react";
import {
  Coins,
  Magnet,
  Shield,
  Zap,
  Crosshair,
  Heart,
  Maximize,
  Pause,
  Play,
  RotateCcw,
  Swords,
  Volume2,
  VolumeX,
} from "lucide-react";

import {
  CHASERS,
  DIFFICULTIES,
  MAX_HEALTH,
  MAX_LEVEL,
  PICKUPS,
  VEHICLES,
  type Difficulty,
  type ThemeId,
  type VehicleId,
} from "@/game/config";
import {
  NO_INPUT,
  createGame,
  setView,
  step,
  type GameState,
  type InputState,
} from "@/game/engine";
import { renderGame, type Joystick } from "@/game/render";
import {
  DEFAULT_GARAGE,
  buyMap,
  buyVehicle,
  normalizeGarage,
  selectMap,
  selectVehicle,
  type Garage,
} from "@/game/shop";
import {
  playClash,
  playCoin,
  playEmpty,
  playHit,
  playKill,
  playLose,
  playPickup,
  playShoot,
  playWin,
  setMuted,
  unlockAudio,
} from "@/game/sound";

import { HomeMenu } from "./HomeMenu";
import { Shop } from "./Shop";
import { cgAd, cgAdsAvailable, cgGameplay, cgHappyTime, cgInit } from "@/lib/crazygames";

type Screen = "menu" | "shop" | "playing" | "paused" | "won" | "lost";

interface Hud {
  health: number;
  crashes: number;
  target: number;
  level: number;
  coins: number;
  hasGun: boolean;
  ammo: number;
  magnet: number;
  nitro: number;
  shield: boolean;
}

type Progress = Record<Difficulty, number>;
const PROGRESS_KEY = "dino-drift-progress-v1";
const MUTE_KEY = "dino-drift-muted";
const COINS_KEY = "dino-drift-coins-v1";
const GARAGE_KEY = "dino-drift-garage-v1";
const DEFAULT_PROGRESS: Progress = { easy: 1, normal: 1, hard: 1 };

function createDemo(
  view: { w: number; h: number },
  vehicle: VehicleId,
  theme: ThemeId = VEHICLES[vehicle].theme,
) {
  return createGame("normal", 4, { view, demo: true, initialDinos: 3, vehicle, theme });
}

function save(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* ignore */
  }
}

export function DinoDrift() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef<GameState | null>(null);
  const screenRef = useRef<Screen>("menu");
  const joyRef = useRef<(Joystick & { id: number }) | null>(null);
  const keysRef = useRef(new Set<string>());
  const driftRef = useRef(false);
  const fireRef = useRef(false);
  const sizeRef = useRef({ w: 390, h: 844, dpr: 1, zoom: 0.63 });
  const endTimerRef = useRef<number | null>(null);
  const hudRef = useRef<Hud>({
    health: MAX_HEALTH,
    crashes: 0,
    target: 3,
    level: 1,
    coins: 0,
    hasGun: false,
    ammo: 0,
    magnet: 0,
    nitro: 0,
    shield: false,
  });

  const [screen, setScreenState] = useState<Screen>("menu");
  const [difficulty, setDifficulty] = useState<Difficulty>("normal");
  const [level, setLevel] = useState(1);
  const [progress, setProgress] = useState<Progress>(DEFAULT_PROGRESS);
  const [hud, setHud] = useState<Hud>(hudRef.current);
  const [muted, setMutedState] = useState(false);
  const [isTouch, setIsTouch] = useState(false);
  const [drifting, setDrifting] = useState(false);
  const [firing, setFiring] = useState(false);
  const [totalCoins, setTotalCoins] = useState(0);
  const [garage, setGarageState] = useState<Garage>(DEFAULT_GARAGE);
  const garageRef = useRef<Garage>(DEFAULT_GARAGE);

  const setScreen = useCallback((s: Screen) => {
    screenRef.current = s;
    setScreenState(s);
  }, []);

  const viewSize = () => {
    const sz = sizeRef.current;
    return { w: sz.w / sz.zoom, h: sz.h / sz.zoom };
  };

  // Load saved progress + settings (browser only)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(PROGRESS_KEY);
      if (raw) {
        const p = { ...DEFAULT_PROGRESS, ...(JSON.parse(raw) as Partial<Progress>) };
        setProgress(p);
        setLevel(p.normal);
      }
      const c = Number(localStorage.getItem(COINS_KEY) ?? 0);
      if (Number.isFinite(c) && c > 0) setTotalCoins(Math.floor(c));
      const g = localStorage.getItem(GARAGE_KEY);
      if (g) {
        const parsed = normalizeGarage(JSON.parse(g));
        garageRef.current = parsed;
        setGarageState(parsed);
        if (screenRef.current === "menu")
          stateRef.current = createDemo(viewSize(), parsed.selected, parsed.selectedMap);
      }
      const m = localStorage.getItem(MUTE_KEY) === "1";
      setMutedState(m);
      setMuted(m);
    } catch {
      /* ignore */
    }
    setIsTouch(window.matchMedia("(pointer: coarse)").matches);
  }, []);

  // Canvas sizing
  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const resize = () => {
      const w = wrap.clientWidth;
      const h = wrap.clientHeight;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const zoom = Math.max(0.58, Math.min(1.1, Math.min(w, h) / 620));
      sizeRef.current = { w, h, dpr, zoom };
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, []);

  // Main loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    if (!stateRef.current) stateRef.current = createDemo(viewSize(), garageRef.current.selected);

    let raf = 0;
    let last = performance.now();

    const readInput = (st: GameState): InputState => {
      const keys = keysRef.current;
      const left = keys.has("arrowleft") || keys.has("a");
      const right = keys.has("arrowright") || keys.has("d");
      const down = keys.has("arrowdown") || keys.has("s");
      const hb = keys.has(" ") || keys.has("shift") || driftRef.current;
      const fire = keys.has("f") || keys.has("enter") || fireRef.current;
      let targetAngle: number | null = null;
      const j = joyRef.current;
      if (j) {
        const dx = j.x - j.ox;
        const dy = j.y - j.oy;
        if (Math.hypot(dx, dy) > 12) targetAngle = Math.atan2(dy, dx);
      }
      void st;
      return {
        targetAngle,
        steer: (right ? 1 : 0) - (left ? 1 : 0),
        throttle: down ? -1 : 1,
        handbrake: hb,
        fire,
      };
    };

    const handleEvents = (st: GameState) => {
      for (const ev of st.events) {
        if (ev.type === "clash") {
          playClash();
          navigator.vibrate?.(40);
        } else if (ev.type === "hit") {
          playHit();
          navigator.vibrate?.(120);
        } else if (ev.type === "coin") {
          playCoin();
          setTotalCoins((prev) => {
            const next = prev + 1;
            try {
              localStorage.setItem(COINS_KEY, String(next));
            } catch {
              /* ignore */
            }
            return next;
          });
        } else if (ev.type === "gun" || ev.type === "ammo" || ev.type === "magnet" || ev.type === "nitro" || ev.type === "shield") {
          playPickup();
          navigator.vibrate?.(30);
        } else if (ev.type === "shoot") {
          playShoot();
        } else if (ev.type === "empty") {
          playEmpty();
        } else if (ev.type === "kill") {
          playKill();
        } else if (ev.type === "won") {
          playWin();
          const diff = st.difficulty;
          const next = Math.min(MAX_LEVEL, st.level + 1);
          setProgress((prev) => {
            const updated = { ...prev, [diff]: Math.max(prev[diff], next) };
            try {
              localStorage.setItem(PROGRESS_KEY, JSON.stringify(updated));
            } catch {
              /* ignore */
            }
            return updated;
          });
          endTimerRef.current = window.setTimeout(() => setScreen("won"), 1400);
        } else if (ev.type === "lost") {
          playLose();
          navigator.vibrate?.([80, 60, 200]);
          endTimerRef.current = window.setTimeout(() => setScreen("lost"), 1000);
        }
      }
      st.events.length = 0;
    };

    const syncHud = (st: GameState) => {
      const h = hudRef.current;
      const health = Math.ceil(st.player.health);
      if (
        h.health !== health ||
        h.crashes !== st.crashes ||
        h.target !== st.target ||
        h.level !== st.level ||
        h.coins !== st.coins ||
        h.hasGun !== st.gun.has ||
        h.ammo !== st.gun.ammo ||
        h.magnet !== Math.ceil(st.magnet) ||
        h.nitro !== Math.ceil(st.nitro) ||
        h.shield !== st.shield
      ) {
        hudRef.current = {
          health,
          crashes: st.crashes,
          target: st.target,
          level: st.level,
          coins: st.coins,
          hasGun: st.gun.has,
          ammo: st.gun.ammo,
          magnet: Math.ceil(st.magnet),
          nitro: Math.ceil(st.nitro),
          shield: st.shield,
        };
        setHud(hudRef.current);
      }
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const st = stateRef.current;
      if (!st) return;
      const sz = sizeRef.current;
      setView(st, sz.w / sz.zoom, sz.h / sz.zoom);
      const scr = screenRef.current;
      if (scr === "menu" || scr === "shop") {
        const wave = Math.sin(st.time * 0.45);
        step(st, dt, { ...NO_INPUT, steer: wave * 0.75, handbrake: wave > 0.88 });
        st.player.health = MAX_HEALTH;
        st.events.length = 0;
      } else if (scr !== "paused") {
        step(st, dt, readInput(st));
        handleEvents(st);
        syncHud(st);
      }
      renderGame(ctx, st, {
        cssW: sz.w,
        cssH: sz.h,
        dpr: sz.dpr,
        zoom: sz.zoom,
        joystick: scr === "playing" ? joyRef.current : null,
        showIndicators: scr === "playing" || scr === "paused",
      });
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [setScreen]);

  const startLevel = useCallback(
    (diff: Difficulty, lvl: number) => {
      unlockAudio();
      if (endTimerRef.current) window.clearTimeout(endTimerRef.current);
      stateRef.current = createGame(diff, lvl, {
        view: viewSize(),
        vehicle: garageRef.current.selected,
        theme: garageRef.current.selectedMap,
      });
      joyRef.current = null;
      driftRef.current = false;
      setDrifting(false);
      fireRef.current = false;
      setFiring(false);
      setDifficulty(diff);
      setLevel(lvl);
      setScreen("playing");
    },
    [setScreen],
  );

  const toMenu = useCallback(() => {
    if (endTimerRef.current) window.clearTimeout(endTimerRef.current);
    stateRef.current = createDemo(
      viewSize(),
      garageRef.current.selected,
      garageRef.current.selectedMap,
    );
    joyRef.current = null;
    setLevel((l) => l);
    setScreen("menu");
  }, [setScreen]);

  const togglePause = useCallback(() => {
    if (screenRef.current === "playing") {
      joyRef.current = null;
      fireRef.current = false;
      setFiring(false);
      setScreen("paused");
    } else if (screenRef.current === "paused") setScreen("playing");
  }, [setScreen]);

  // CrazyGames: tell the portal when real gameplay runs.
  useEffect(() => {
    cgInit();
  }, []);
  useEffect(() => {
    cgGameplay(screen === "playing");
    if (screen === "won") cgHappyTime();
  }, [screen]);

  // Keyboard
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === "escape" || k === "p") {
        togglePause();
        return;
      }
      if (
        screenRef.current === "playing" &&
        ["arrowleft", "arrowright", "arrowup", "arrowdown", " "].includes(k)
      ) {
        e.preventDefault();
      }
      keysRef.current.add(k);
    };
    const up = (e: KeyboardEvent) => keysRef.current.delete(e.key.toLowerCase());
    const blur = () => keysRef.current.clear();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  }, [togglePause]);

  // Touch / mouse joystick (drag anywhere)
  const local = (e: React.PointerEvent) => {
    const rect = wrapRef.current!.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (screenRef.current !== "playing") return;
    if ((e.target as HTMLElement).closest("[data-ui]")) return;
    if (joyRef.current) return;
    unlockAudio();
    const { x, y } = local(e);
    joyRef.current = { id: e.pointerId, ox: x, oy: y, x, y };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const j = joyRef.current;
    if (!j || j.id !== e.pointerId) return;
    const { x, y } = local(e);
    j.x = x;
    j.y = y;
    const dx = x - j.ox;
    const dy = y - j.oy;
    const len = Math.hypot(dx, dy);
    const max = 70;
    if (len > max) {
      j.ox = x - (dx / len) * max;
      j.oy = y - (dy / len) * max;
    }
  };
  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyRef.current?.id === e.pointerId) joyRef.current = null;
  };

  const setDrift = (on: boolean) => {
    driftRef.current = on;
    setDrifting(on);
  };

  const setFire = (on: boolean) => {
    fireRef.current = on;
    setFiring(on);
  };

  const toggleMute = () => {
    const m = !muted;
    setMutedState(m);
    setMuted(m);
    try {
      localStorage.setItem(MUTE_KEY, m ? "1" : "0");
    } catch {
      /* ignore */
    }
  };

  const setGarage = (g: Garage) => {
    const changed =
      g.selected !== garageRef.current.selected || g.selectedMap !== garageRef.current.selectedMap;
    garageRef.current = g;
    setGarageState(g);
    save(GARAGE_KEY, JSON.stringify(g));
    if (changed) stateRef.current = createDemo(viewSize(), g.selected, g.selectedMap);
  };

  const [bonusClaimed, setBonusClaimed] = useState(false);
  useEffect(() => {
    if (screen === "won" || screen === "lost") setBonusClaimed(false);
  }, [screen]);

  const doubleCoins = async () => {
    const earned = hud.coins;
    if (bonusClaimed || earned <= 0) return;
    const ok = await cgAd("rewarded");
    if (!ok) return;
    setBonusClaimed(true);
    playPickup();
    setTotalCoins((c) => {
      const n = c + earned;
      save(COINS_KEY, String(n));
      return n;
    });
  };

  const afterAd = (fn: () => void) => () => {
    void cgAd("midgame").then(fn);
  };

  const buy = (id: VehicleId) => {
    const r = buyVehicle(totalCoins, garageRef.current, id);
    if (!r.ok) return;
    unlockAudio();
    playPickup();
    setTotalCoins(r.coins);
    save(COINS_KEY, String(r.coins));
    setGarage(r.garage);
  };

  const chooseVehicle = (id: VehicleId) => {
    unlockAudio();
    setGarage(selectVehicle(garageRef.current, id));
  };

  const buyWorld = (id: ThemeId) => {
    const r = buyMap(totalCoins, garageRef.current, id);
    if (!r.ok) return;
    unlockAudio();
    playPickup();
    setTotalCoins(r.coins);
    save(COINS_KEY, String(r.coins));
    setGarage(r.garage);
  };

  const chooseMap = (id: ThemeId) => {
    unlockAudio();
    setGarage(selectMap(garageRef.current, id));
  };

  const chooseDifficulty = (d: Difficulty) => {
    setDifficulty(d);
    setLevel(progress[d]);
  };

  const unlocked = progress[difficulty];
  const healthSegs = 20;
  const filledSegs = Math.ceil((hud.health / MAX_HEALTH) * healthSegs);
  const inGame = screen !== "menu" && screen !== "shop";
  const ride = VEHICLES[garage.selected];
  const chaser = CHASERS[ride.chaser];

  return (
    <div
      ref={wrapRef}
      className="game-root"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

      {inGame && (
        <>
          <div className="safe-top pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-3 px-4">
            <div>
              <div className="flex items-center gap-2">
                <Heart
                  className="h-7 w-7 fill-foreground text-foreground drop-shadow-ink"
                  strokeWidth={1.5}
                />
                <span className="game-label text-2xl">HEALTH</span>
              </div>
              <div className="health-bar mt-1" aria-label={`Health ${hud.health}`}>
                {Array.from({ length: healthSegs }, (_, i) => (
                  <span key={i} className="health-seg" data-on={i < filledSegs} />
                ))}
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span
                  key={hud.coins}
                  className="hud-pill clash-pop flex items-center gap-1.5 px-3 py-1"
                  aria-label={`${hud.coins} coins`}
                >
                  <Coins className="h-5 w-5 text-primary drop-shadow-ink" strokeWidth={2.5} />
                  <span className="game-label text-xl">{hud.coins}</span>
                </span>
                {hud.magnet > 0 && (
                  <span
                    className="hud-pill flex items-center gap-1.5 px-3 py-1"
                    aria-label={`Magnet ${hud.magnet} seconds`}
                  >
                    <Magnet
                      className="h-5 w-5 text-destructive-soft drop-shadow-ink"
                      strokeWidth={2.5}
                    />
                    <span className="game-label text-xl">{hud.magnet}s</span>
                  </span>
                )}
                {hud.nitro > 0 && (
                  <span className="hud-pill flex items-center gap-1.5 px-3 py-1" aria-label={`Nitro ${hud.nitro} seconds`}>
                    <Zap className="h-5 w-5 text-primary drop-shadow-ink" strokeWidth={2.5} />
                    <span className="game-label text-xl">{hud.nitro}s</span>
                  </span>
                )}
                {hud.shield && (
                  <span className="hud-pill flex items-center gap-1.5 px-3 py-1" aria-label="Shield ready">
                    <Shield className="h-5 w-5 text-accent drop-shadow-ink" strokeWidth={2.5} />
                  </span>
                )}
                {hud.hasGun && (
                  <span
                    key={`ammo-${hud.ammo === 0}`}
                    className="hud-pill clash-pop flex items-center gap-1.5 px-3 py-1"
                    data-empty={hud.ammo === 0}
                    aria-label={`${hud.ammo} bullets`}
                  >
                    <Crosshair
                      className="h-5 w-5 text-foreground drop-shadow-ink"
                      strokeWidth={2.5}
                    />
                    <span
                      className={`game-label text-xl ${hud.ammo === 0 ? "text-destructive-soft" : ""}`}
                    >
                      {hud.ammo}/{PICKUPS.maxAmmo}
                    </span>
                  </span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                data-ui
                type="button"
                onClick={toggleMute}
                className="icon-btn pointer-events-auto"
                aria-label={muted ? "Unmute" : "Mute"}
              >
                {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
              </button>
              <button
                data-ui
                type="button"
                onClick={() => {
                  if (document.fullscreenElement) void document.exitFullscreen();
                  else void document.documentElement.requestFullscreen?.().catch(() => {});
                }}
                className="icon-btn pointer-events-auto hidden md:inline-flex"
                aria-label="Toggle full screen"
              >
                <Maximize className="h-5 w-5" />
              </button>
              <button
                data-ui
                type="button"
                onClick={togglePause}
                className="icon-btn pointer-events-auto"
                aria-label="Pause"
              >
                <Pause className="h-5 w-5 fill-current" />
              </button>
            </div>
          </div>

          <div className="pointer-events-none absolute inset-x-0 top-[calc(env(safe-area-inset-top)+5.5rem)] flex flex-col items-center gap-2">
            <span className="hud-pill game-label px-3 py-0.5 text-base">
              {DIFFICULTIES[difficulty].label} · Level {hud.level}
            </span>
            <div key={hud.crashes} className="hud-pill clash-pop flex items-center gap-3 px-5 py-2">
              <Swords className="h-8 w-8 text-foreground drop-shadow-ink" strokeWidth={2.5} />
              <span className="game-label text-4xl">
                {hud.crashes}/{hud.target}
              </span>
            </div>
          </div>

          {screen === "playing" && isTouch && (
            <button
              data-ui
              type="button"
              className="drift-btn safe-bottom absolute bottom-0 right-4"
              data-active={drifting}
              onPointerDown={(e) => {
                e.stopPropagation();
                unlockAudio();
                setDrift(true);
              }}
              onPointerUp={() => setDrift(false)}
              onPointerCancel={() => setDrift(false)}
              onPointerLeave={() => setDrift(false)}
              onContextMenu={(e) => e.preventDefault()}
            >
              DRIFT
            </button>
          )}

          {screen === "playing" && isTouch && hud.hasGun && (
            <button
              data-ui
              type="button"
              className="drift-btn fire-btn absolute bottom-[calc(env(safe-area-inset-bottom)+8rem)] right-4"
              data-active={firing}
              data-empty={hud.ammo === 0}
              onPointerDown={(e) => {
                e.stopPropagation();
                unlockAudio();
                setFire(true);
              }}
              onPointerUp={() => setFire(false)}
              onPointerCancel={() => setFire(false)}
              onPointerLeave={() => setFire(false)}
              onContextMenu={(e) => e.preventDefault()}
            >
              FIRE
            </button>
          )}

          {screen === "playing" && hud.hasGun && hud.ammo === 0 && (
            <p className="pointer-events-none absolute inset-x-0 bottom-44 text-center game-label text-lg text-destructive-soft">
              Out of bullets — grab a bullet box!
            </p>
          )}

          {screen === "playing" && hud.crashes === 0 && (
            <p className="hint-fade pointer-events-none absolute inset-x-0 bottom-28 text-center game-label text-lg">
              {isTouch ? "Drag anywhere to steer" : "← → steer · Space drift · ↓ brake"}
              <br />
              <span className="text-base opacity-90">
                Make the {chaser.name} crash into each other!
              </span>
              {!hud.hasGun && (
                <>
                  <br />
                  <span className="text-base opacity-90">
                    Follow the gold arrow to find the gun
                  </span>
                </>
              )}
            </p>
          )}
        </>
      )}

      {screen === "menu" && (
        <HomeMenu
          coins={totalCoins}
          muted={muted}
          onToggleMute={toggleMute}
          vehicle={garage.selected}
          theme={garage.selectedMap}
          difficulty={difficulty}
          onDifficulty={chooseDifficulty}
          level={level}
          unlocked={unlocked}
          onLevel={setLevel}
          onPlay={() => startLevel(difficulty, level)}
          onShop={() => setScreen("shop")}
        />
      )}

      {screen === "shop" && (
        <Shop
          coins={totalCoins}
          garage={garage}
          onBuy={buy}
          onSelect={chooseVehicle}
          onBuyMap={buyWorld}
          onSelectMap={chooseMap}
          onBack={() => setScreen("menu")}
        />
      )}

      {screen === "paused" && (
        <div data-ui className="overlay">
          <div className="panel flex w-full max-w-xs flex-col items-center gap-3 p-6">
            <h2 className="game-title text-5xl">PAUSED</h2>
            <button
              type="button"
              className="btn-game btn-game-primary w-full"
              onClick={() => setScreen("playing")}
            >
              <Play className="h-5 w-5 fill-current" /> RESUME
            </button>
            <button
              type="button"
              className="btn-game btn-game-secondary w-full"
              onClick={() => startLevel(difficulty, level)}
            >
              <RotateCcw className="h-5 w-5" /> RESTART
            </button>
            <button type="button" className="btn-game btn-game-ghost w-full" onClick={toMenu}>
              MENU
            </button>
          </div>
        </div>
      )}

      {screen === "won" && (
        <div data-ui className="overlay">
          <div className="panel flex w-full max-w-xs flex-col items-center gap-3 p-6 text-center">
            <p className="panel-heading">
              {DIFFICULTIES[difficulty].label} · Level {level}
            </p>
            <h2 className="game-title text-5xl text-primary">CLEARED!</h2>
            <p className="game-label text-lg">
              {hud.target} {chaser.name} clashed
            </p>
            <p className="game-label flex items-center gap-1.5 text-lg">
              <Coins className="h-5 w-5 text-primary" strokeWidth={2.5} /> +{hud.coins} coins
            </p>
            {cgAdsAvailable() && hud.coins > 0 && (
              <button
                type="button"
                className="btn-game btn-game-secondary w-full"
                disabled={bonusClaimed}
                onClick={doubleCoins}
              >
                <Coins className="h-5 w-5" /> {bonusClaimed ? "COINS DOUBLED!" : "WATCH AD: DOUBLE COINS"}
              </button>
            )}
            {level < MAX_LEVEL && (
              <button
                type="button"
                className="btn-game btn-game-primary w-full"
                onClick={afterAd(() => startLevel(difficulty, level + 1))}
              >
                <Play className="h-5 w-5 fill-current" /> NEXT LEVEL
              </button>
            )}
            <button
              type="button"
              className="btn-game btn-game-secondary w-full"
              onClick={() => startLevel(difficulty, level)}
            >
              <RotateCcw className="h-5 w-5" /> REPLAY
            </button>
            <button type="button" className="btn-game btn-game-ghost w-full" onClick={toMenu}>
              MENU
            </button>
          </div>
        </div>
      )}

      {screen === "lost" && (
        <div data-ui className="overlay">
          <div className="panel flex w-full max-w-xs flex-col items-center gap-3 p-6 text-center">
            <p className="panel-heading">
              {DIFFICULTIES[difficulty].label} · Level {level}
            </p>
            <h2 className="game-title text-5xl text-destructive-soft">{chaser.loseWord}</h2>
            <p className="game-label text-lg">
              {hud.crashes}/{hud.target} clashes
            </p>
            <p className="game-label flex items-center gap-1.5 text-lg">
              <Coins className="h-5 w-5 text-primary" strokeWidth={2.5} /> +{hud.coins} coins
            </p>
            {cgAdsAvailable() && hud.coins > 0 && (
              <button
                type="button"
                className="btn-game btn-game-secondary w-full"
                disabled={bonusClaimed}
                onClick={doubleCoins}
              >
                <Coins className="h-5 w-5" /> {bonusClaimed ? "COINS DOUBLED!" : "WATCH AD: DOUBLE COINS"}
              </button>
            )}
            <button
              type="button"
              className="btn-game btn-game-primary w-full"
              onClick={afterAd(() => startLevel(difficulty, level))}
            >
              <RotateCcw className="h-5 w-5" /> TRY AGAIN
            </button>
            <button type="button" className="btn-game btn-game-ghost w-full" onClick={toMenu}>
              MENU
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
