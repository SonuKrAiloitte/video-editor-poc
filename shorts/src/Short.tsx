import React from "react";
import { AbsoluteFill, Audio, Easing, Sequence, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import data from "./scenes.json";
import { Stage } from "./three/Stage";
import type { VisualName } from "./three/visuals";

type Scene = (typeof data.scenes)[number];
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Two-line title. The small line lands first, the big one follows. */
const Title: React.FC<{ scene: Scene }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const late = scene.visual === "remedies" ? 88 : 0; // the question comes after the four remedies
  const line = (delay: number) => {
    const p = spring({ frame: frame - delay - late, fps, config: { damping: 15, stiffness: 190 } });
    return { opacity: interpolate(p, [0, 0.5], [0, 1], clamp), transform: `translateY(${(1 - p) * 46}px)` };
  };
  return (
    <div style={{ position: "absolute", left: 80, top: 215, fontFamily: '"Baloo 2"', fontWeight: 800, textShadow: "0 5px 22px rgba(0,0,0,.5)" }}>
      <div style={{ fontSize: 76, lineHeight: 1.15, color: "#fff6e6", ...line(1) }}>{scene.small}</div>
      <div style={{ fontSize: scene.visual === "tubeStop" ? 215 : 146, lineHeight: 1.12, color: scene.accent, ...line(5) }}>{scene.big}</div>
    </div>
  );
};

/** Spoken line. Word timing is spread evenly until a real voiceover gives us timestamps. */
const Caption: React.FC<{ scene: Scene }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const words = scene.say.split(" ");
  const active = Math.min(words.length - 1, Math.floor((frame / ((scene.to - scene.from) * 0.88)) * words.length));
  return (
    <div style={{ position: "absolute", left: 90, right: 150, top: 1440, textAlign: "center", fontFamily: "Mukta", fontWeight: 700, fontSize: 56, lineHeight: 1.35 }}>
      <span style={{ background: "rgba(18,12,8,.74)", color: "#fff6e6", padding: "6px 24px", borderRadius: 14, boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone" }}>
        {words.map((w, i) => (
          <span key={i} style={{ color: i === active ? "#ffd23f" : undefined }}>{w}{i < words.length - 1 ? " " : ""}</span>
        ))}
      </span>
    </div>
  );
};

/** Marker strokes, drawn on over the picture. */
const Strokes: React.FC<{ paths: string[]; start: number; width?: number; each?: number }> = ({ paths, start, width = 24, each = 7 }) => {
  const frame = useCurrentFrame();
  return (
    <svg viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0, filter: "drop-shadow(0 6px 8px rgba(0,0,0,.4))" }}>
      {paths.map((d, i) => {
        const p = interpolate(frame, [start + i * each, start + (i + 1) * each], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) });
        return p > 0 && <path key={i} d={d} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} fill="none" stroke="#f0321e" strokeWidth={width} strokeLinecap="round" />;
      })}
    </svg>
  );
};

const LABELS = [
  { t: "टूथपेस्ट", x: 285, y: 905 },
  { t: "हल्दी", x: 790, y: 905 },
  { t: "तेल", x: 285, y: 1335 },
  { t: "बर्फ", x: 790, y: 1335 },
];
export const REMEDY_AT = [8, 30, 50, 68];

const Labels = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return LABELS.map((l, i) => {
    const p = spring({ frame: frame - REMEDY_AT[i]! - 5, fps, config: { damping: 13, stiffness: 210 } });
    return (
      <div key={l.t} style={{ position: "absolute", left: l.x, top: l.y, transform: `translate(-50%,-50%) rotate(${[-3, 2, 2, -3][i]}deg) scale(${p})`, background: "#f7ecd2", color: "#2c1a10", fontFamily: '"Baloo 2"', fontWeight: 800, fontSize: 54, lineHeight: 1.2, padding: "8px 26px 0", borderRadius: 5, boxShadow: "0 8px 16px rgba(0,0,0,.4)" }}>
        {l.t}
      </div>
    );
  });
};

const SceneView: React.FC<{ scene: Scene }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const hit = scene.visual === "tubeStop" ? Math.max(0, 1 - frame / 9) * 16 : 0;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ transform: `translate(${(random(`x${frame}`) - 0.5) * hit}px, ${(random(`y${frame}`) - 0.5) * hit}px) scale(${1 + hit / 500})` }}>
        <Stage visual={scene.visual as VisualName} wall={scene.wall} />
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "linear-gradient(rgba(0,0,0,.5), rgba(0,0,0,0) 34%, rgba(0,0,0,0) 72%, rgba(0,0,0,.45))" }} />
      {scene.visual === "tubeStop" && <Strokes start={6} width={34} paths={["M250 720 C450 900 640 1080 830 1290", "M840 710 C660 890 450 1090 240 1300"]} />}
      {scene.visual === "blob" && <Strokes start={16} width={18} each={16} paths={["M800 830 C600 700 260 760 225 1000 C200 1250 480 1340 700 1290 C930 1230 930 900 720 800"]} />}
      {scene.visual === "remedies" && <Labels />}
      <Title scene={scene} />
      <Caption scene={scene} />
    </AbsoluteFill>
  );
};

/** Film grain and vignette tie the scenes together. */
const Finish = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 52%, rgba(0,0,0,0) 48%, rgba(0,0,0,.42) 100%)" }} />
      <svg width="1080" height="1920" style={{ position: "absolute", opacity: 0.13, mixBlendMode: "overlay" }}>
        <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed={Math.floor(frame / 2) % 8} /><feColorMatrix type="saturate" values="0" /></filter>
        <rect width="1080" height="1920" filter="url(#grain)" />
      </svg>
    </AbsoluteFill>
  );
};

export const Short: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#111" }}>
    {data.scenes.map((s) => (
      <Sequence key={s.from} from={s.from} durationInFrames={s.to - s.from}><SceneView scene={s} /></Sequence>
    ))}
    <Finish />
    <Audio src={staticFile("sfx.wav")} />
  </AbsoluteFill>
);
