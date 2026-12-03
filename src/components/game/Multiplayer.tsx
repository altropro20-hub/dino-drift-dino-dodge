import { Link } from "@tanstack/react-router";
import { ArrowLeft, Bot, Check, LogOut, Search, Users, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";

import { playPickup } from "@/game/sound";
import { supabase } from "@/integrations/supabase/client";
import {
  DIFFICULTIES,
  DIFFICULTY_ORDER,
  VEHICLES,
  VEHICLE_ORDER,
  type Difficulty,
  type VehicleId,
} from "@/game/config";
import { RACE_COLORS as C } from "@/game/palette";
import {
  aiRaceInput,
  catchUpFactor,
  raceProgress,
  clampLaps,
  generateTrack,
  startRacer,
  stepRacer,
  type Racer,
  type Track,
} from "@/game/race";
import { drawVehicle } from "@/game/sprites";
import { normalizeGarage } from "@/game/shop";

const GARAGE_KEY = "dino-drift-garage-v1";
const USERNAME_RE = /^[a-z0-9_]{3,16}$/;
const emailFor = (u: string) => `${u.toLowerCase()}@drift-players.app`;

interface Profile { id: string; username: string }
interface RaceRow { id: string; host_id: string; guest_id: string; laps: number; seed: number; status: string; winner_id: string | null }
interface AiRace { laps: number; skill: Difficulty; seed: number }

export function Multiplayer() {
  const [me, setMe] = useState<Profile | null>(null);
  const [ready, setReady] = useState(false);
  const [race, setRace] = useState<RaceRow | null>(null);
  const [aiRace, setAiRace] = useState<AiRace | null>(null);
  const [mode, setMode] = useState<"friends" | "ai">("friends");

  useEffect(() => {
    const load = async () => {
      const { data } = await supabase.auth.getUser();
      if (data.user) {
        const { data: p } = await supabase.from("profiles").select("id, username").eq("id", data.user.id).maybeSingle();
        setMe(p ?? { id: data.user.id, username: "player" });
      } else setMe(null);
      setReady(true);
    };
    void load();
    const { data: sub } = supabase.auth.onAuthStateChange((e) => {
      if (e === "SIGNED_IN" || e === "SIGNED_OUT") void load();
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  return (
    <div className="home-menu min-h-screen">
      <div className="mx-auto w-full max-w-3xl px-4 pb-8">
        <div className="safe-top flex items-center justify-between py-3">
          <Link to="/" className="inline-flex items-center gap-2 text-lg"><ArrowLeft className="h-6 w-6" /> Back</Link>
          {me && (
            <button type="button" className="inline-flex items-center gap-2" onClick={() => supabase.auth.signOut()}>
              @{me.username} <LogOut className="h-5 w-5" />
            </button>
          )}
        </div>
        <h1 className="mb-5 text-5xl tracking-wide md:text-7xl">RACE</h1>
        {race && race.status === "accepted" ? (
          <RaceView me={me!} race={race} onExit={() => setRace(null)} />
        ) : aiRace ? (
          <AIRaceView race={aiRace} onExit={() => setAiRace(null)} />
        ) : (
          <>
            <div className="home-field mb-5 grid grid-cols-2" aria-label="Race mode">
              <button type="button" data-active={mode === "friends"} className="home-tab flex items-center justify-center gap-2 py-3" onClick={() => setMode("friends")}>
                <Users className="h-5 w-5" /> FRIENDS
              </button>
              <button type="button" data-active={mode === "ai"} className="home-tab flex items-center justify-center gap-2 py-3" onClick={() => setMode("ai")}>
                <Bot className="h-5 w-5" /> VS AI
              </button>
            </div>
            {mode === "ai" ? (
              <AISetup onStart={setAiRace} />
            ) : !ready ? (
              <p>Loading…</p>
            ) : !me ? (
              <AuthForm />
            ) : (
              <Lobby me={me} onStart={setRace} />
            )}
          </>
        )}
      </div>
    </div>
  );
}

function LapPicker({ laps, onChange }: { laps: number; onChange: (laps: number) => void }) {
  return (
    <div className="home-field grid grid-cols-5 md:grid-cols-10">
      {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
        <button key={n} type="button" onClick={() => onChange(n)} data-active={laps === n} className="home-tab py-2" aria-label={`${n} lap${n === 1 ? "" : "s"}`}>
          {n}
        </button>
      ))}
    </div>
  );
}

function AISetup({ onStart }: { onStart: (race: AiRace) => void }) {
  const [laps, setLaps] = useState(3);
  const [skill, setSkill] = useState<Difficulty>("normal");

  return (
    <div className="home-bar space-y-5 rounded-2xl p-5">
      <div>
        <p className="mb-1 flex items-center gap-2 text-2xl"><Bot className="h-7 w-7" /> Race the AI</p>
        <p className="text-[var(--menu-muted)]">No sign-in needed. The AI drives the same vehicle as you on a new obstacle track.</p>
      </div>
      <div className="space-y-2">
        <p className="home-label">Track length</p>
        <LapPicker laps={laps} onChange={setLaps} />
      </div>
      <div className="space-y-2">
        <p className="home-label">AI skill</p>
        <div className="home-field grid grid-cols-3">
          {DIFFICULTY_ORDER.map((d) => (
            <button key={d} type="button" data-active={skill === d} className="home-tab py-3" onClick={() => setSkill(d)}>
              {DIFFICULTIES[d].label}
            </button>
          ))}
        </div>
      </div>
      <button
        type="button"
        className="home-play h-14 w-full"
        onClick={() => onStart({ laps: clampLaps(laps), skill, seed: Math.floor(Math.random() * 0x100000000) })}
      >
        START {laps} LAP{laps === 1 ? "" : "S"}
      </button>
    </div>
  );
}

function AuthForm() {
  const [mode, setMode] = useState<"in" | "up">("up");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const u = username.trim().toLowerCase();
    if (!USERNAME_RE.test(u)) return setErr("Username: 3–16 letters, numbers or _");
    if (password.length < 6) return setErr("Password needs at least 6 characters");
    setBusy(true); setErr("");
    if (mode === "up") {
      const { data: taken } = await supabase.from("profiles").select("id").ilike("username", u).maybeSingle();
      if (taken) { setBusy(false); return setErr("That username is taken"); }
      const { error } = await supabase.auth.signUp({ email: emailFor(u), password, options: { data: { username: u } } });
      if (error) setErr(error.message.includes("registered") ? "That username is taken" : error.message);
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email: emailFor(u), password });
      if (error) setErr("Wrong username or password");
    }
    setBusy(false);
  };
  return (
    <form onSubmit={submit} className="home-bar space-y-4 rounded-2xl p-5">
      <p className="text-xl">{mode === "up" ? "Pick a unique username" : "Sign in"}</p>
      <input className="home-field w-full px-4 py-3" placeholder="username" autoCapitalize="none" value={username} onChange={(e) => setUsername(e.target.value)} />
      <input className="home-field w-full px-4 py-3" type="password" placeholder="password" value={password} onChange={(e) => setPassword(e.target.value)} />
      {err && <p className="text-destructive">{err}</p>}
      <button className="home-play h-14 w-full text-xl" disabled={busy}>{mode === "up" ? "CREATE PLAYER" : "SIGN IN"}</button>
      <button type="button" className="w-full text-sm underline" onClick={() => setMode(mode === "up" ? "in" : "up")}>
        {mode === "up" ? "Already have a username? Sign in" : "New here? Create a username"}
      </button>
    </form>
  );
}

function Lobby({ me, onStart }: { me: Profile; onStart: (r: RaceRow) => void }) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Profile[]>([]);
  const [laps, setLaps] = useState(3);
  const [races, setRaces] = useState<RaceRow[]>([]);
  const [names, setNames] = useState<Record<string, string>>({});

  const refresh = useCallback(async () => {
    const { data } = await supabase.from("races").select("*").in("status", ["invited", "accepted"])
      .order("created_at", { ascending: false }).limit(20);
    const rows = (data ?? []) as RaceRow[];
    setRaces(rows);
    const ids = [...new Set(rows.flatMap((r) => [r.host_id, r.guest_id]))];
    if (ids.length) {
      const { data: ps } = await supabase.from("profiles").select("id, username").in("id", ids);
      setNames(Object.fromEntries((ps ?? []).map((p) => [p.id, p.username])));
    }
    const live = rows.find((r) => r.status === "accepted" && r.host_id === me.id);
    if (live) onStart(live);
  }, [me.id, onStart]);

  useEffect(() => {
    void refresh();
    const ch = supabase.channel(`races-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "races" }, () => refresh())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [refresh]);

  useEffect(() => {
    const term = q.trim().toLowerCase();
    if (term.length < 2) { setResults([]); return; }
    const t = setTimeout(async () => {
      const { data } = await supabase.from("profiles").select("id, username").ilike("username", `${term.replace(/[%_]/g, "")}%`).neq("id", me.id).limit(8);
      setResults(data ?? []);
    }, 250);
    return () => clearTimeout(t);
  }, [q, me.id]);

  const invite = async (p: Profile) => {
    await supabase.from("races").insert({ host_id: me.id, guest_id: p.id, laps: clampLaps(laps) });
    setQ(""); refresh();
  };
  const respond = async (r: RaceRow, ok: boolean) => {
    const { data } = await supabase.from("races").update({ status: ok ? "accepted" : "declined" }).eq("id", r.id).select().single();
    if (ok && data) onStart(data as RaceRow);
    else refresh();
  };

  const incoming = races.filter((r) => r.guest_id === me.id && r.status === "invited");
  const outgoing = races.filter((r) => r.host_id === me.id && r.status === "invited");

  return (
    <div className="space-y-5">
      <div className="home-bar space-y-4 rounded-2xl p-5">
        <p className="home-label">Laps</p>
        <LapPicker laps={laps} onChange={setLaps} />
        <p className="home-label">Find a friend</p>
        <div className="home-field flex items-center gap-2 px-3">
          <Search className="h-5 w-5" />
          <input className="w-full bg-transparent py-3 outline-none" placeholder="their username" autoCapitalize="none" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        {results.map((p) => (
          <div key={p.id} className="flex items-center justify-between">
            <span>@{p.username}</span>
            <button type="button" className="home-play px-4 py-2 text-base" onClick={() => invite(p)}>INVITE · {laps} LAP{laps > 1 ? "S" : ""}</button>
          </div>
        ))}
        {q.trim().length >= 2 && results.length === 0 && <p className="text-sm opacity-70">No player with that name yet.</p>}
      </div>

      {incoming.length > 0 && (
        <div className="home-bar space-y-3 rounded-2xl p-5">
          <p className="home-label">Invites for you</p>
          {incoming.map((r) => (
            <div key={r.id} className="flex items-center justify-between gap-2">
              <span>@{names[r.host_id] ?? "…"} · {r.laps} laps</span>
              <span className="flex gap-2">
                <button type="button" aria-label="Accept" className="home-play px-3 py-2" onClick={() => respond(r, true)}><Check className="h-5 w-5" /></button>
                <button type="button" aria-label="Decline" className="home-outline-btn !static px-3 py-2" onClick={() => respond(r, false)}><X className="h-5 w-5" /></button>
              </span>
            </div>
          ))}
        </div>
      )}
      {outgoing.length > 0 && (
        <div className="home-bar space-y-2 rounded-2xl p-5">
          <p className="home-label">Waiting for…</p>
          {outgoing.map((r) => <p key={r.id}>@{names[r.guest_id] ?? "…"} · {r.laps} laps</p>)}
        </div>
      )}
    </div>
  );
}

type RaceKey = "left" | "right" | "brake" | "drift";
type Hold = (key: RaceKey) => {
  onPointerDown: () => void;
  onPointerUp: () => void;
  onPointerCancel: () => void;
  onPointerLeave: () => void;
};

function useRaceControls() {
  const keys = useRef<Record<RaceKey, boolean>>({ left: false, right: false, brake: false, drift: false });
  useEffect(() => {
    const kd = (e: KeyboardEvent, v: boolean) => {
      const k = e.key.toLowerCase();
      if (["arrowleft", "arrowright", "arrowdown", " "].includes(k)) e.preventDefault();
      if (k === "arrowleft" || k === "a") keys.current.left = v;
      if (k === "arrowright" || k === "d") keys.current.right = v;
      if (k === "arrowdown" || k === "s") keys.current.brake = v;
      if (k === " ") keys.current.drift = v;
    };
    const down = (e: KeyboardEvent) => kd(e, true), up = (e: KeyboardEvent) => kd(e, false);
    window.addEventListener("keydown", down); window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down); window.removeEventListener("keyup", up);
    };
  }, []);
  const hold: Hold = (key) => ({
    onPointerDown: () => { keys.current[key] = true; },
    onPointerUp: () => { keys.current[key] = false; },
    onPointerCancel: () => { keys.current[key] = false; },
    onPointerLeave: () => { keys.current[key] = false; },
  });
  return { keys, hold };
}

function RaceTouchControls({ hold }: { hold: Hold }) {
  return (
    <div className="absolute inset-x-0 bottom-0 flex justify-between p-4 pb-8">
      <div className="flex gap-3">
        <button type="button" aria-label="Steer left" className="home-outline-btn !static h-20 w-20 justify-center p-0 text-3xl" {...hold("left")}>◀</button>
        <button type="button" aria-label="Steer right" className="home-outline-btn !static h-20 w-20 justify-center p-0 text-3xl" {...hold("right")}>▶</button>
      </div>
      <div className="flex gap-3">
        <button type="button" aria-label="Drift" className="home-outline-btn !static h-20 w-20 justify-center p-2 text-base" {...hold("drift")}>DRIFT</button>
        <button type="button" aria-label="Brake" className="home-outline-btn !static h-20 w-20 justify-center p-2 text-base" {...hold("brake")}>BRAKE</button>
      </div>
    </div>
  );
}

function selectedVehicle(): VehicleId {
  try {
    const selected = normalizeGarage(JSON.parse(localStorage.getItem(GARAGE_KEY) ?? "null")).selected;
    return VEHICLE_ORDER.includes(selected) ? selected : "car";
  } catch {
    return "car";
  }
}

interface Remote { x: number; y: number; angle: number; lap: number; vehicle: VehicleId; name: string; t: number }

function RaceView({ me, race, onExit }: { me: Profile; race: RaceRow; onExit: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hud, setHud] = useState({ lap: 0, oppLap: 0, countdown: 3, off: false });
  const [result, setResult] = useState<string | null>(null);
  const [oppHere, setOppHere] = useState(false);
  const { keys, hold } = useRaceControls();

  useEffect(() => {
    const track: Track = generateTrack(race.seed);
    const slot = race.host_id === me.id ? 0 : 1;
    const car: Racer = startRacer(track, slot);
    const vehicle = selectedVehicle();
    const stats = VEHICLES[vehicle].stats;
    let remote: Remote | null = null;
    let startAt = 0;
    let done = false;

    const ch: RealtimeChannel = supabase.channel(`race-${race.id}`, { config: { presence: { key: me.id }, broadcast: { self: false } } });
    ch.on("broadcast", { event: "pos" }, ({ payload }) => { remote = { ...(payload as Remote), t: performance.now() }; })
      .on("broadcast", { event: "finish" }, ({ payload }) => {
        if (!done) { done = true; setResult(`@${(payload as { name: string }).name} won!`); }
      })
      .on("presence", { event: "sync" }, () => {
        const n = Object.keys(ch.presenceState()).length;
        setOppHere(n >= 2);
        if (n >= 2 && !startAt) startAt = performance.now() + 3000;
      })
      .subscribe((s) => { if (s === "SUBSCRIBED") ch.track({ name: me.username }); });

    const cv = canvasRef.current!;
    const ctx = cv.getContext("2d")!;
    let raf = 0, last = performance.now(), sendT = 0;
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const dpr = window.devicePixelRatio || 1;
      const w = cv.clientWidth, h = cv.clientHeight;
      if (cv.width !== w * dpr) { cv.width = w * dpr; cv.height = h * dpr; }
      const go = startAt > 0 && now >= startAt;
      const k = keys.current;
      if (go && !done) {
        const res = stepRacer(car, track, stats, { steer: (k.right ? 1 : 0) - (k.left ? 1 : 0), targetAngle: null, throttle: k.brake ? -1 : 1, handbrake: k.drift }, dt, race.laps);
        if (res.lapDone && car.finished) {
          done = true;
          ch.send({ type: "broadcast", event: "finish", payload: { name: me.username } });
          supabase.from("races").update({ status: "finished", winner_id: me.id }).eq("id", race.id).is("winner_id", null).then(() => {});
          setResult("You won! 🏆");
        }
      }
      sendT -= dt;
      if (sendT <= 0) {
        sendT = 1 / 15;
        ch.send({ type: "broadcast", event: "pos", payload: { x: car.x, y: car.y, angle: car.angle, lap: car.lap, vehicle, name: me.username } });
        setHud({ lap: car.lap, oppLap: remote?.lap ?? 0, countdown: startAt ? Math.max(0, Math.ceil((startAt - now) / 1000)) : 3, off: car.offTrack });
      }
      draw(ctx, dpr, w, h, track, car, vehicle, remote, now);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      supabase.removeChannel(ch);
    };
  }, [race, me, keys]);

  return (
    <div className="fixed inset-0 z-50 touch-none select-none">
      <canvas ref={canvasRef} className="h-full w-full" />
      <div className="safe-top pointer-events-none absolute inset-x-0 top-0 flex justify-between p-4 text-xl">
        <span className="home-bar rounded-xl px-3 py-1">You: lap {Math.min(hud.lap + 1, race.laps)}/{race.laps}</span>
        <span className="home-bar rounded-xl px-3 py-1">Friend: {Math.min(hud.oppLap + 1, race.laps)}/{race.laps}</span>
      </div>
      {!oppHere && !result && <p className="home-bar absolute left-1/2 top-24 -translate-x-1/2 rounded-xl px-4 py-2">Waiting for your friend to join…</p>}
      {oppHere && hud.countdown > 0 && <p className="absolute left-1/2 top-1/3 -translate-x-1/2 text-8xl">{hud.countdown}</p>}
      {hud.off && !result && <p className="absolute left-1/2 top-24 -translate-x-1/2 text-lg">Off track — slow!</p>}
      {result && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-6 bg-background/70">
          <p className="text-5xl">{result}</p>
          <button type="button" className="home-play px-8 py-3 text-xl" onClick={onExit}>BACK TO LOBBY</button>
        </div>
      )}
      <RaceTouchControls hold={hold} />
    </div>
  );
}

function AIRaceView({ race, onExit }: { race: AiRace; onExit: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hud, setHud] = useState({ lap: 0, oppLap: 0, countdown: 3, off: false });
  const [result, setResult] = useState<string | null>(null);
  const { keys, hold } = useRaceControls();

  useEffect(() => {
    const track = generateTrack(race.seed);
    const car = startRacer(track, 0);
    const ai = startRacer(track, 1);
    const vehicle = selectedVehicle();
    const stats = VEHICLES[vehicle].stats;
    const cv = canvasRef.current!;
    const ctx = cv.getContext("2d")!;
    const startAt = performance.now() + 3000;
    let done = false;
    let elapsed = 0;
    let raf = 0;
    let last = performance.now();
    let hudT = 0;
    let prevBoost = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const dpr = window.devicePixelRatio || 1;
      const w = cv.clientWidth, h = cv.clientHeight;
      if (cv.width !== w * dpr) { cv.width = w * dpr; cv.height = h * dpr; }
      const go = now >= startAt;
      const k = keys.current;
      if (go && !done) {
        elapsed += dt;
        const pc = raceProgress(car, track), pa = raceProgress(ai, track), tot = track.pts.length;
        stepRacer(car, track, stats, {
          steer: (k.right ? 1 : 0) - (k.left ? 1 : 0),
          targetAngle: null,
          throttle: k.brake ? -1 : 1,
          handbrake: k.drift,
        }, dt, race.laps, catchUpFactor(pc, pa, tot, false));
        if (car.boost > 0 && car.boost > prevBoost + 0.1) playPickup();
        prevBoost = car.boost;
        if (car.finished) {
          done = true;
          setResult("You won! 🏆");
        } else {
          stepRacer(ai, track, stats, aiRaceInput(ai, track, race.skill, elapsed), dt, race.laps, catchUpFactor(pa, pc, tot, true));
          if (ai.finished) {
            done = true;
            setResult(`${DIFFICULTIES[race.skill].label} AI won!`);
          }
        }
      }
      hudT -= dt;
      if (hudT <= 0) {
        hudT = 1 / 15;
        setHud({ lap: car.lap, oppLap: ai.lap, countdown: Math.max(0, Math.ceil((startAt - now) / 1000)), off: car.offTrack });
      }
      draw(ctx, dpr, w, h, track, car, vehicle, { x: ai.x, y: ai.y, angle: ai.angle, lap: ai.lap, vehicle, name: "AI", t: now }, now);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [race, keys]);

  return (
    <div className="fixed inset-0 z-50 touch-none select-none">
      <canvas ref={canvasRef} className="h-full w-full" />
      <div className="safe-top pointer-events-none absolute inset-x-0 top-0 flex justify-between p-4 text-xl">
        <span className="home-bar rounded-xl px-3 py-1">You: lap {Math.min(hud.lap + 1, race.laps)}/{race.laps}</span>
        <span className="home-bar rounded-xl px-3 py-1">AI: {Math.min(hud.oppLap + 1, race.laps)}/{race.laps}</span>
      </div>
      {hud.countdown > 0 && <p className="absolute left-1/2 top-1/3 -translate-x-1/2 text-8xl">{hud.countdown}</p>}
      {hud.off && !result && <p className="absolute left-1/2 top-24 -translate-x-1/2 text-lg">Off track — slow!</p>}
      {result && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-6 bg-background/70">
          <p className="text-5xl">{result}</p>
          <button type="button" className="home-play px-8 py-3 text-xl" onClick={onExit}>RACE AGAIN</button>
        </div>
      )}
      <RaceTouchControls hold={hold} />
    </div>
  );
}

function draw(ctx: CanvasRenderingContext2D, dpr: number, w: number, h: number, track: Track, car: Racer, vehicle: VehicleId, remote: Remote | null, now: number) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = C.grass;
  ctx.fillRect(0, 0, w, h);
  ctx.translate(w / 2 - car.x, h / 2 - car.y);
  const path = () => {
    ctx.beginPath();
    track.pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath();
  };
  ctx.lineJoin = "round";
  // Continuous raised guardrails outside both kerbs; the road overpaints the middle.
  path(); ctx.strokeStyle = C.shadow; ctx.lineWidth = track.width + 42; ctx.stroke();
  path(); ctx.strokeStyle = C.rock; ctx.lineWidth = track.width + 34; ctx.stroke();
  path(); ctx.strokeStyle = C.rockLight; ctx.lineWidth = track.width + 28; ctx.stroke();
  path(); ctx.strokeStyle = C.kerbRed; ctx.lineWidth = track.width + 18; ctx.stroke();
  ctx.setLineDash([30, 30]); ctx.strokeStyle = C.kerb; ctx.stroke(); ctx.setLineDash([]);
  path(); ctx.strokeStyle = C.road; ctx.lineWidth = track.width; ctx.stroke();
  ctx.setLineDash([40, 40]); path(); ctx.strokeStyle = C.roadLine; ctx.lineWidth = 4; ctx.stroke(); ctx.setLineDash([]);
  const a = track.pts[0]!, b = track.pts[1]!;
  const ang = Math.atan2(b.y - a.y, b.x - a.x);
  ctx.save(); ctx.translate(a.x, a.y); ctx.rotate(ang);
  for (let i = 0; i < 14; i++) for (let j = 0; j < 2; j++) {
    ctx.fillStyle = (i + j) % 2 ? C.startA : C.startB;
    ctx.fillRect(j * 15 - 15, -track.width / 2 + i * (track.width / 14), 15, track.width / 14);
  }
  ctx.restore();
  for (const o of track.obstacles) {
    ctx.fillStyle = C.shadow; ctx.beginPath(); ctx.arc(o.x + 4, o.y + 5, o.r, 0, Math.PI * 2); ctx.fill();
    if (o.kind === "cone") {
      ctx.fillStyle = C.cone; ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = C.coneStripe; ctx.beginPath(); ctx.arc(o.x, o.y, o.r * 0.45, 0, Math.PI * 2); ctx.fill();
    } else if (o.kind === "rock") {
      ctx.fillStyle = C.rock; ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = C.rockLight; ctx.beginPath(); ctx.arc(o.x - 5, o.y - 5, o.r * 0.5, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = C.barrel; ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = C.barrelTop; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(o.x, o.y, o.r * 0.6, 0, Math.PI * 2); ctx.stroke();
    }
  }
  const drawCar = (x: number, y: number, angle: number, id: VehicleId, name: string) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
    drawVehicle(ctx, id, { angle, braking: false, hasGun: false, time: now / 1000, speed: 300, shadow: C.shadow, beam: false });
    ctx.restore();
    ctx.font = "14px Outfit, sans-serif"; ctx.textAlign = "center";
    const tw = ctx.measureText(name).width + 12;
    ctx.fillStyle = C.nameTag; ctx.fillRect(x - tw / 2, y - 52, tw, 20);
    ctx.fillStyle = C.nameText; ctx.fillText(name, x, y - 37);
  };
  if (remote) drawCar(remote.x, remote.y, remote.angle, VEHICLE_ORDER.includes(remote.vehicle) ? remote.vehicle : "car", remote.name === "You" ? "You" : remote.name === "AI" ? "AI" : `@${remote.name}`);
  if (car.boost > 0 || car.driftCharge > 0.35) {
    ctx.fillStyle = car.boost > 0 ? C.boostGlow : C.driftCharge;
    ctx.beginPath(); ctx.arc(car.x, car.y, 34 + (car.boost > 0 ? Math.sin(now / 40) * 4 : car.driftCharge * 8), 0, Math.PI * 2); ctx.fill();
  }
  drawCar(car.x, car.y, car.angle, vehicle, "You");
}
