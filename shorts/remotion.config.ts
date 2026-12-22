import { Config } from "@remotion/cli/config";
import { existsSync } from "node:fs";

// Software GL, so the 3D scenes render the same on a machine without a GPU.
Config.setChromiumOpenGlRenderer("swangle");
Config.setVideoImageFormat("jpeg");
Config.setJpegQuality(95);
Config.setCrf(18);
Config.setOverwriteOutput(true);
Config.setDelayRenderTimeoutInMilliseconds(120000);

// Use an already installed browser when there is one; otherwise Remotion downloads its own.
const local = process.env.CHROME_PATH ?? "/opt/pw-browsers/chromium_headless_shell";
if (existsSync(local)) Config.setBrowserExecutable(local);
