// Usage: node scripts/make-sfx.mjs <video>. Writes public/<video>.wav: quiet, fully synthesised effects (nothing sampled, nothing to license).
// Cut times come from src/videos/<video>.json, so they follow the edit.
import { readFileSync, writeFileSync } from "node:fs";

const id = process.argv[2] ?? "burn";
const url = (p) => new URL(p, import.meta.url);
const { fps, durationInFrames, scenes } = JSON.parse(readFileSync(url(`../src/videos/${id}.json`)));
const SR = 48000;
const out = new Float32Array(Math.round((durationInFrames / fps) * SR));

let seed = 7;
const noise = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
/** Adds `len` seconds of fn(t) starting at `at` seconds. */
const add = (at, len, fn) => {
  const s = Math.round(at * SR);
  for (let i = 0; i < len * SR && s + i < out.length; i++) if (s + i >= 0) out[s + i] += fn(i / SR);
};
const lowpass = (hz) => {
  let y = 0;
  return (x) => (y += (1 - Math.exp((-2 * Math.PI * hz) / SR)) * (x - y));
};
const T = Math.PI * 2;
const whoosh = (at) => {
  const f = lowpass(1500);
  add(at - 0.14, 0.32, (t) => f(noise()) * Math.sin((Math.PI * t) / 0.32) ** 2 * 0.3);
};
const thud = (at, g = 0.5) => add(at, 0.5, (t) => Math.sin(T * (48 * t + 5 * (1 - Math.exp(-t * 26)))) * Math.exp(-t * 9) * g);
const tap = (at) => {
  thud(at, 0.2);
  add(at, 0.09, (t) => noise() * Math.exp(-t * 90) * 0.14);
};
const clink = (at) => [2140, 3480, 5230].forEach((hz, i) => add(at, 0.6, (t) => Math.sin(T * hz * t) * Math.exp(-t * (9 + i * 5)) * (0.07 / (i + 1))));
const at = (name) => scenes.find((s) => s.visual === name).from / fps;

// Room tone.
const room = lowpass(240);
add(0, durationInFrames / fps, () => room(noise()) * 0.035);
for (const s of scenes.slice(1)) whoosh(s.from / fps);
const tracks = {
  burn() {
    thud(at("tubeStop"), 0.75);
    {
      const lo = lowpass(7000), hi = lowpass(1800), end = scenes.find((s) => s.visual === "tawa"), len = (end.to - end.from) / fps;
      add(at("tawa"), len, (t) => {
        const n = lo(noise());
        return (n - hi(n)) * 0.13 * Math.min(1, t * 6, (len - t) * 6) * (0.8 + 0.2 * Math.sin(T * 5 * t));
      });
    }
    clink(at("chai") + 16 / fps);
    {
      const f = lowpass(900);
      add(at("chai") + 14 / fps, 0.7, (t) => f(noise()) * Math.exp(-t * 5) * 0.3);
    }
    for (const f of [8, 30, 50, 68]) tap(at("remedies") + (f + 3) / fps);
    clink(at("remedies") + 33 / fps);
    {
      // Skin: a low pulse while the heat is stuck, then the tap and a hiss of steam. Frames match `skin` in visuals.ts.
      const t0 = at("skin"), end = durationInFrames / fps;
      for (const f of [8, 36, 64]) { thud(t0 + f / fps, 0.3); thud(t0 + f / fps + 0.18, 0.18); }
      whoosh(t0 + 100 / fps);
      clink(t0 + 116 / fps);
      const run = end - t0 - 118 / fps, lo = lowpass(2600), hi = lowpass(350);
      add(t0 + 118 / fps, run, (t) => { const n = lo(noise()); return (n - hi(n)) * 0.24 * Math.min(1, t * 5, (run - t) * 5) * (0.85 + 0.15 * Math.sin(T * 7.3 * t)); });
      const a = lowpass(9000), b = lowpass(3500);
      add(t0 + 124 / fps, 1.6, (t) => { const n = a(noise()); return (n - b(n)) * 0.22 * Math.min(1, t * 12) * Math.exp(-t * 2.2); });
    }
  },
  // Frames match the scenes in src/three/cricket-visuals.ts.
  swing() {
    const crowd = (from, len, g) => {
      const lo = lowpass(1500), hi = lowpass(320);
      add(from, len, (t) => { const n = lo(noise()); return (n - hi(n)) * g * Math.min(1, t * 2, (len - t) * 3) * (0.8 + 0.2 * Math.sin(T * 0.9 * t)); });
    };
    const crack = (at) => { thud(at, 0.5); add(at, 0.16, (t) => (noise() * 0.35 + Math.sin(T * 820 * t) * 0.3) * Math.exp(-t * 42)); };
    const fly = (from, len) => { const f = lowpass(900); add(from, len, (t) => f(noise()) * Math.sin((Math.PI * t) / len) ** 2 * 0.4); };
    const a = at("swingIn"), z = at("swingOut");
    crowd(a, 100 / fps, 0.12);
    fly(a + 14 / fps, 1.7);
    for (let i = 0; i < 5; i++) { const f = lowpass(2600); add(at("rub") + (4 + i * 12) / fps, 0.3, (t) => f(noise()) * Math.sin((Math.PI * t) / 0.3) * 0.22); }
    const air = at("air"), len = z - air, w = lowpass(620);
    add(air, len, (t) => w(noise()) * 0.42 * Math.min(1, t * 2, (len - t) * 4) * (0.85 + 0.15 * Math.sin(T * 2.6 * t)));
    thud(air + 166 / fps, 0.5);
    crowd(z, 104 / fps, 0.12);
    fly(z + 56 / fps, 1.6);
    crack(z + 104 / fps);
    crowd(z + 104 / fps, 86 / fps, 0.42);
  },
};
tracks[id]();

const peak = out.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
const gain = Math.min(1, 0.7 / peak);
const buf = Buffer.alloc(44 + out.length * 2);
buf.write("RIFF", 0); buf.writeUInt32LE(36 + out.length * 2, 4); buf.write("WAVEfmt ", 8);
buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(SR, 24);
buf.writeUInt32LE(SR * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write("data", 36); buf.writeUInt32LE(out.length * 2, 40);
out.forEach((x, i) => buf.writeInt16LE(Math.round(x * gain * 32767), 44 + i * 2));
writeFileSync(url(`../public/${id}.wav`), buf);
console.log(`${id}.wav: ${(out.length / SR).toFixed(1)}s, peak ${(peak * gain).toFixed(2)}`);
