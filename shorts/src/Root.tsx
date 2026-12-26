import { AbsoluteFill, Composition, Still } from "remotion";
import { Short, type Video } from "./Short";
import { Stage } from "./three/Stage";
import burn from "./videos/burn.json";
import swing from "./videos/swing.json";

/** Composition id = file name in src/videos = name of the sound file. */
const videos: Record<string, Video> = { burn, swing };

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
  {Object.entries(videos).map(([id, video]) => (
    <Composition key={id} id={id} component={Short} width={1080} height={1920} fps={video.fps} durationInFrames={video.durationInFrames} defaultProps={{ id, video }} />
  ))}
  </>
);
