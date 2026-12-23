import type React from "react";
import { AbsoluteFill, Composition, Still } from "remotion";
import data from "./scenes.json";
import { Short, Title } from "./Short";
import { Stage } from "./three/Stage";

/** 2048x1152 channel art. Phones show only the middle 1235x338, so the name and four props sit inside it. */
const Banner = () => (
  <AbsoluteFill>
    <Stage visual="banner" wall="#1f5a5c" shift={0} />
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", fontFamily: '"Barlow Condensed"', fontWeight: 800, textTransform: "uppercase", color: "#fff6e6", textShadow: "0 4px 22px rgba(0,0,0,.6)" }}>
      <div style={{ fontSize: 158, lineHeight: 0.95 }}>But <span style={{ color: "#ffd23f" }}>Why</span></div>
      <div style={{ fontSize: 100, lineHeight: 0.95 }}>Sonu<span style={{ color: "#ffd23f" }}>?</span></div>
    </AbsoluteFill>
  </AbsoluteFill>
);

/** Look test for the diorama style: tilt-shift blur above and below the model. */
const SkinTest = () => {
  const blur = (dir: string, stop: string): React.CSSProperties => ({ backdropFilter: "blur(9px)", maskImage: `linear-gradient(${dir}, #000 ${stop}, transparent calc(${stop} + 14%))` });
  return (
    <AbsoluteFill>
      <Stage visual="skin" wall="#1b3f8f" />
      <AbsoluteFill style={blur("to bottom", "18%")} />
      <AbsoluteFill style={blur("to top", "14%")} />
      <AbsoluteFill style={{ background: "linear-gradient(rgba(0,0,0,.45), rgba(0,0,0,0) 34%, rgba(0,0,0,0) 78%, rgba(0,0,0,.4))" }} />
      <Title title={{ at: 0, small: "The heat is", big: "Trapped inside", color: "#ff8a4a" }} still={false} />
    </AbsoluteFill>
  );
};

export const Root = () => (
  <>
  <Still id="Banner" component={Banner} width={2048} height={1152} />
  <Composition id="SkinTest" component={SkinTest} width={1080} height={1920} fps={30} durationInFrames={90} />
  <Composition id="Short" component={Short} width={1080} height={1920} fps={data.fps} durationInFrames={data.durationInFrames} />
  </>
);
