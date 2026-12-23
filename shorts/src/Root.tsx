import { AbsoluteFill, Composition, Still } from "remotion";
import data from "./scenes.json";
import { Short } from "./Short";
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

export const Root = () => (
  <>
  <Still id="Banner" component={Banner} width={2048} height={1152} />
  <Composition id="Short" component={Short} width={1080} height={1920} fps={data.fps} durationInFrames={data.durationInFrames} />
  </>
);
