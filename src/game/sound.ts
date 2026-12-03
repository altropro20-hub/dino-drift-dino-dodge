let ctx: AudioContext | null = null;
let muted = false;

export function unlockAudio() {
  if (typeof window === "undefined") return;
  if (!ctx) {
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
  }
  if (ctx.state === "suspended") void ctx.resume();
}

export function setMuted(m: boolean) {
  muted = m;
}

function ready() {
  return ctx && !muted ? ctx : null;
}

function noiseBurst(a: AudioContext, dur: number, from: number, to: number, gain: number) {
  const len = Math.floor(a.sampleRate * dur);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = a.createBufferSource();
  src.buffer = buf;
  const f = a.createBiquadFilter();
  f.type = "lowpass";
  f.frequency.setValueAtTime(from, a.currentTime);
  f.frequency.exponentialRampToValueAtTime(to, a.currentTime + dur);
  const g = a.createGain();
  g.gain.setValueAtTime(gain, a.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + dur);
  src.connect(f).connect(g).connect(a.destination);
  src.start();
}

function tone(a: AudioContext, type: OscillatorType, from: number, to: number, dur: number, gain: number, delay = 0) {
  const o = a.createOscillator();
  const g = a.createGain();
  const t = a.currentTime + delay;
  o.type = type;
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + dur + 0.05);
}

export function playClash() {
  const a = ready();
  if (!a) return;
  noiseBurst(a, 0.55, 1400, 120, 0.7);
  tone(a, "sine", 140, 40, 0.4, 0.5);
}

export function playHit() {
  const a = ready();
  if (!a) return;
  tone(a, "square", 200, 60, 0.18, 0.18);
  noiseBurst(a, 0.15, 900, 200, 0.3);
}

export function playWin() {
  const a = ready();
  if (!a) return;
  [523, 659, 784, 1046].forEach((f, i) => tone(a, "triangle", f, f, 0.22, 0.25, i * 0.11));
}

export function playLose() {
  const a = ready();
  if (!a) return;
  [392, 330, 262, 196].forEach((f, i) => tone(a, "sawtooth", f, f * 0.97, 0.25, 0.12, i * 0.16));
}

export function playCoin() {
  const a = ready();
  if (!a) return;
  tone(a, "square", 988, 988, 0.07, 0.08);
  tone(a, "square", 1319, 1319, 0.16, 0.08, 0.06);
}

export function playPickup() {
  const a = ready();
  if (!a) return;
  [440, 660, 880].forEach((f, i) => tone(a, "triangle", f, f * 1.02, 0.14, 0.2, i * 0.06));
}

/** Short menu feedback, using the same audio context and mute setting as gameplay. */
export function playMenuSound(action: "select" | "start" = "select") {
  unlockAudio();
  const a = ready();
  if (!a) return;
  if (action === "start") {
    [330, 440, 660].forEach((f, i) => tone(a, "triangle", f, f, 0.16, 0.12, i * 0.06));
  } else {
    tone(a, "sine", 620, 880, 0.07, 0.1);
  }
}

export function playShoot() {
  const a = ready();
  if (!a) return;
  noiseBurst(a, 0.12, 3000, 300, 0.35);
  tone(a, "square", 320, 90, 0.08, 0.12);
}

export function playEmpty() {
  const a = ready();
  if (!a) return;
  tone(a, "square", 1800, 1600, 0.03, 0.08);
}

export function playKill() {
  const a = ready();
  if (!a) return;
  noiseBurst(a, 0.3, 1200, 150, 0.45);
  tone(a, "sawtooth", 260, 70, 0.25, 0.15);
}
