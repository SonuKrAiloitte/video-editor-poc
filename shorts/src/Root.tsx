import { Composition } from "remotion";
import data from "./scenes.json";
import { Short } from "./Short";

export const Root = () => (
  <Composition id="Short" component={Short} width={1080} height={1920} fps={data.fps} durationInFrames={data.durationInFrames} />
);
