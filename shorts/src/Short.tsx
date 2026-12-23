import React from "react";
import { AbsoluteFill, Audio, Easing, Sequence, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import data from "./scenes.json";
import { PICTURE_SHIFT, Stage } from "./three/Stage";
import type { VisualName } from "./three/visuals";

type Scene = (typeof data.scenes)[number];
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Two-line English title; the voice is Hindi. The small line lands first, the big one follows. */
export const Title: React.FC<{ title: Scene["titles"][number]; still: boolean }> = ({ title, still }) => {
  const frame = useCurrentFrame() - title.at;
  const { fps } = useVideoConfig();
  const line = (delay: number) => {
    const p = spring({ frame: frame - delay, fps, config: { damping: 17, stiffness: 210 } });
    return { opacity: interpolate(p, [0, 0.5], [0, 1], clamp), transform: `translateY(${(1 - p) * 40}px)` };
  };
  const big = Math.min(230, 1900 / title.big.length); // keeps long lines clear of the right edge
  return (
    <div style={{ position: "absolute", left: 76, top: 230, fontFamily: '"Barlow Condensed"', fontWeight: 800, textTransform: "uppercase", textShadow: "0 4px 26px rgba(0,0,0,.45)", whiteSpace: "nowrap" }}>
      <div style={{ fontSize: 92, lineHeight: 1, color: "#fff6e6", ...(still ? {} : line(0)) }}>{title.small}</div>
      <div style={{ fontSize: big, lineHeight: 0.98, color: title.color, ...line(3) }}>{title.big}</div>
    </div>
  );
};

/** Marker strokes, drawn on over the picture. */
const Strokes: React.FC<{ paths: string[]; start: number; width?: number; each?: number }> = ({ paths, start, width = 24, each = 7 }) => {
  const frame = useCurrentFrame();
  return (
    <svg viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0, transform: `translateY(${PICTURE_SHIFT}px)`, filter: "drop-shadow(0 6px 8px rgba(0,0,0,.4))" }}>
      {paths.map((d, i) => {
        const p = interpolate(frame, [start + i * each, start + (i + 1) * each], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) });
        return p > 0 && <path key={i} d={d} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} fill="none" stroke="#f0321e" strokeWidth={width} strokeLinecap="round" />;
      })}
    </svg>
  );
};

const SceneView: React.FC<{ scene: Scene }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const titleIndex = scene.titles.findLastIndex((t) => frame >= t.at);
  const title = scene.titles[titleIndex];
  const hit = scene.visual === "tubeStop" ? Math.max(0, 1 - frame / 9) * 16 : 0;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ transform: `translate(${(random(`x${frame}`) - 0.5) * hit}px, ${(random(`y${frame}`) - 0.5) * hit}px) scale(${1 + hit / 500})` }}>
        <Stage visual={scene.visual as VisualName} wall={scene.wall} />
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "linear-gradient(rgba(0,0,0,.5), rgba(0,0,0,0) 34%, rgba(0,0,0,0) 80%, rgba(0,0,0,.35))" }} />
      {scene.visual === "tubeStop" && <Strokes start={6} width={34} paths={["M260 690 C450 860 640 1030 830 1230", "M840 680 C660 850 450 1040 250 1240"]} />}
      {scene.visual === "blob" && <Strokes start={16} width={18} each={16} paths={["M880 850 C680 730 190 760 120 980 C70 1190 420 1270 680 1240 C1010 1200 1030 900 760 800"]} />}
      {title && <Title key={title.at} title={title} still={scene.titles[titleIndex - 1]?.small === title.small} />}
    </AbsoluteFill>
  );
};

/** Film grain and vignette tie the scenes together. */
const Finish = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 52%, rgba(0,0,0,0) 48%, rgba(0,0,0,.34) 100%)" }} />
      <svg width="1080" height="1920" style={{ position: "absolute", opacity: 0.07, mixBlendMode: "overlay" }}>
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
