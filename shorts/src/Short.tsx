import React from "react";
import { AbsoluteFill, Audio, Easing, Sequence, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { PICTURE_SHIFT, Stage } from "./three/Stage";
import type { VisualName } from "./three/visuals";

interface Scene {
  from: number;
  to: number;
  visual: string;
  wall: string;
  /** Hindi voiceover line, for reference while editing. */
  say: string;
  titles: { at: number; small: string; big: string; color: string }[];
}
export interface Video {
  title: string;
  fps: number;
  durationInFrames: number;
  scenes: Scene[];
}
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Two-line English title over the Hindi voice. Words land one at a time, at speaking pace. */
const Title: React.FC<{ title: Scene["titles"][number]; still: boolean }> = ({ title, still }) => {
  const frame = useCurrentFrame() - title.at;
  const { fps } = useVideoConfig();
  const small = title.small.split(" ");
  const words = (list: string[], first: number) =>
    list.map((w, i) => {
      const p = first < 0 ? 1 : spring({ frame: frame - (first + i) * 4, fps, config: { damping: 17, stiffness: 240 } });
      return <span key={i} style={{ display: "inline-block", marginRight: "0.24em", opacity: interpolate(p, [0, 0.4], [0, 1], clamp), transform: `translateY(${(1 - p) * 34}px) scale(${0.9 + 0.1 * p})` }}>{w}</span>;
    });
  const big = Math.min(230, 1900 / title.big.length); // keeps long lines clear of the right edge
  return (
    <div style={{ position: "absolute", left: 76, top: 230, fontFamily: '"Barlow Condensed"', fontWeight: 800, textTransform: "uppercase", textShadow: "0 4px 26px rgba(0,0,0,.45)", whiteSpace: "nowrap" }}>
      <div style={{ fontSize: 92, lineHeight: 1, color: "#fff6e6" }}>{words(small, still ? -1 : 0)}</div>
      <div style={{ fontSize: big, lineHeight: 0.98, color: title.color }}>{words(title.big.split(" "), still ? 0 : small.length)}</div>
    </div>
  );
};

/** Tilt-shift: soft above and below the model, which is what makes it read as a miniature. */
const TiltShift = () => {
  const blur = (dir: string, solid: number): React.CSSProperties => ({ backdropFilter: "blur(9px)", maskImage: `linear-gradient(${dir}, #000 ${solid}%, transparent ${solid + 14}%)` });
  return (
    <>
      <AbsoluteFill style={blur("to bottom", 18)} />
      <AbsoluteFill style={blur("to top", 14)} />
    </>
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
        <TiltShift />
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "linear-gradient(rgba(0,0,0,.5), rgba(0,0,0,0) 34%, rgba(0,0,0,0) 80%, rgba(0,0,0,.35))" }} />
      {scene.visual === "tubeStop" && <Strokes start={6} width={34} paths={["M260 690 C450 860 640 1030 830 1230", "M840 680 C660 850 450 1040 250 1240"]} />}
      {scene.visual === "skin" && <div style={{ position: "absolute", left: 80, top: 1530, fontFamily: '"Barlow Condensed"', fontWeight: 800, fontSize: 36, color: "rgba(255,246,230,.7)" }}>Model, not to scale</div>}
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

export const Short: React.FC<{ video: Video; id: string }> = ({ video, id }) => (
  <AbsoluteFill style={{ backgroundColor: "#111" }}>
    {video.scenes.map((s) => (
      <Sequence key={s.from} from={s.from} durationInFrames={s.to - s.from}><SceneView scene={s} /></Sequence>
    ))}
    <Finish />
    <Audio src={staticFile(`${id}.wav`)} />
  </AbsoluteFill>
);
